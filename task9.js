const fs = require("fs");

function log(level, fn, options) {
  options = options || {};
  var name = fn.name || "anonymous";

  function toStr(v) {
    try {
      return JSON.stringify(v);
    } catch (e) {
      return String(v);
    }
  }

  function makeEntry(args, result, err, timeMs, isAsync) {
    var entry = {
      timestamp: new Date().toISOString(),
      level: level,
      name: name,
      args: args,
      result: result,
      error: err ? (err.message || String(err)) : null,
      timeMs: timeMs,
      async: isAsync,
      argTypes: args ? args.map(function (a) { return typeof a; }) : null,
      resultType: typeof result
    };

    var msg = entry.timestamp + " [" + entry.level + "] " + entry.name;
    if (err) {
      msg += " error=" + entry.error + " timeMs=" + entry.timeMs;
      msg += " args=" + toStr(entry.args);
    } else if (entry.level === "DEBUG") {
      msg += " args=" + toStr(entry.args);
      msg += " result=" + toStr(entry.result);
      msg += " timeMs=" + entry.timeMs;
      msg += " async=" + entry.async;
      msg += " argTypes=" + toStr(entry.argTypes);
      msg += " resultType=" + entry.resultType;
    } else {
      msg += " args=" + toStr(entry.args);
      msg += " result=" + toStr(entry.result);
      msg += " timeMs=" + entry.timeMs;
    }

    entry.msg = msg;
    return entry;
  }

  function write(entry) {
    var out;
    if (options.formatter) {
      out = options.formatter(entry);
    } else if (options.json) {
      out = JSON.stringify(entry);
    } else {
      out = entry.msg;
    }

    if (options.file) {
      fs.appendFileSync(options.file, String(out) + "\n");
    } else {
      console.log(out);
    }
  }

  return function () {
    var args = Array.prototype.slice.call(arguments);
    var start = Date.now();
    try {
      var result = fn.apply(this, args);
      if (result && typeof result.then === "function") {
        return result.then(function (value) {
          var timeMs = Date.now() - start;
          if (level !== "ERROR") {
            write(makeEntry(args, value, null, timeMs, true));
          }
          return value;
        }).catch(function (err) {
          var timeMs = Date.now() - start;
          write(makeEntry(args, null, err, timeMs, true));
          throw err;
        });
      } else {
        var timeMs = Date.now() - start;
        if (level !== "ERROR") {
          write(makeEntry(args, result, null, timeMs, false));
        }
        return result;
      }
    } catch (err) {
      var timeMs = Date.now() - start;
      write(makeEntry(args, null, err, timeMs, false));
      throw err;
    }
  };
}

function add(a, b) {
  return a + b;
}

async function asyncMultiply(a, b) {
  return a * b;
}

function brokenFunction() {
  throw new Error("Something broke");
}

var logAdd = log("INFO", add);
logAdd(2, 3);

var logAsync = log("DEBUG", asyncMultiply);
async function runAsyncDemo() {
  var r = await logAsync(3, 4);
  console.log("async result:", r);
}
runAsyncDemo();

var logBroken = log("ERROR", brokenFunction);
try {
  logBroken();
} catch (e) {
}

var logJson = log("INFO", add, { json: true });
logJson(5, 6);

var logFile = log("INFO", add, { file: "task9.log" });
logFile(7, 8);
