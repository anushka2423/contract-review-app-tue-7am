(function () {
  "use strict";

  // Paste your webhook URL here.
  var WEBHOOK_URL = "<Your Webhook URL>";

  // ---- Upload & preview ----
  var dropZone = document.getElementById("drop-zone");
  var fileInput = document.getElementById("file-input");
  var viewer = document.getElementById("viewer");
  var frame = document.getElementById("pdf-frame");
  var fileMeta = document.getElementById("file-meta");
  var fileName = document.getElementById("file-name");
  var fileSize = document.getElementById("file-size");
  var docCount = document.getElementById("doc-count");
  var replaceBtn = document.getElementById("replace-btn");
  var uploadError = document.getElementById("upload-error");
  var currentUrl = null;
  var currentFile = null;

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(1) + " MB";
  }

  function showError(msg) {
    uploadError.textContent = msg;
    uploadError.hidden = !msg;
  }

  function loadFile(file) {
    if (!file) return;
    var isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      showError("Please choose a PDF file.");
      return;
    }
    showError("");
    currentFile = file;
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(file);
    frame.src = currentUrl;
    fileName.textContent = file.name;
    fileSize.textContent = formatSize(file.size);
    docCount.textContent = "Reviewing 1 document";
    dropZone.hidden = true;
    viewer.hidden = false;
    fileMeta.hidden = false;
    replaceBtn.hidden = false;
  }

  dropZone.addEventListener("click", function () { fileInput.click(); });
  dropZone.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); }
  });
  replaceBtn.addEventListener("click", function () { fileInput.click(); });
  fileInput.addEventListener("change", function () {
    loadFile(fileInput.files[0]);
    fileInput.value = ""; // allow re-selecting the same file
  });

  ["dragenter", "dragover"].forEach(function (ev) {
    dropZone.addEventListener(ev, function (e) {
      e.preventDefault();
      dropZone.classList.add("dragover");
    });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    dropZone.addEventListener(ev, function (e) {
      e.preventDefault();
      dropZone.classList.remove("dragover");
    });
  });
  dropZone.addEventListener("drop", function (e) {
    loadFile(e.dataTransfer.files[0]);
  });

  // ---- Chat ----
  var form = document.getElementById("chat-form");
  var input = document.getElementById("chat-input");
  var sendBtn = form.querySelector("button[type=submit]");
  var messages = document.getElementById("messages");
  var emptyState = document.getElementById("empty-state");

  function scrollDown() { messages.scrollTop = messages.scrollHeight; }

  function clearEmpty() {
    if (emptyState) { emptyState.remove(); emptyState = null; }
  }

  function addMessage(text, who, extraClass) {
    clearEmpty();
    var el = document.createElement("div");
    el.className = "msg " + who + (extraClass ? " " + extraClass : "");
    el.textContent = text;
    messages.appendChild(el);
    scrollDown();
    return el;
  }

  // Assistant reply: answer, then citations and reasoning beneath it.
  function addAnswer(data) {
    clearEmpty();
    var el = document.createElement("div");
    el.className = "msg bot";

    var answer = document.createElement("div");
    answer.className = "answer";
    answer.textContent = data.response;
    el.appendChild(answer);

    if (data.citation.length) {
      var h = document.createElement("div");
      h.className = "meta-label";
      h.textContent = "Citations";
      el.appendChild(h);
      data.citation.forEach(function (c) {
        var q = document.createElement("blockquote");
        q.className = "citation";
        q.textContent = c;
        el.appendChild(q);
      });
    }

    if (data.reasoning) {
      var r = document.createElement("div");
      r.className = "meta-label";
      r.textContent = "Reasoning";
      el.appendChild(r);
      var rt = document.createElement("div");
      rt.className = "reasoning";
      rt.textContent = data.reasoning;
      el.appendChild(rt);
    }

    messages.appendChild(el);
    scrollDown();
  }

  function addTyping() {
    var el = document.createElement("div");
    el.className = "msg bot typing";
    el.setAttribute("aria-label", "Assistant is typing");
    el.innerHTML = "<span></span><span></span><span></span>";
    messages.appendChild(el);
    scrollDown();
    return el;
  }

  // Validate / normalise the webhook JSON into {response, citation[], reasoning}.
  function normalise(raw) {
    var data = raw;
    if (Array.isArray(data)) data = data[0];          // some webhook tools wrap in an array
    if (typeof data === "string") data = JSON.parse(data);
    if (!data || typeof data.response !== "string") {
      throw new Error("Unexpected response format from webhook.");
    }
    return {
      response: data.response,
      citation: Array.isArray(data.citation)
        ? data.citation.filter(function (c) { return typeof c === "string"; })
        : [],
      reasoning: typeof data.reasoning === "string" ? data.reasoning : ""
    };
  }

  function askWebhook(file, message) {
    var body = new FormData();
    body.append("file", file, file.name);
    body.append("message", message);
    return fetch(WEBHOOK_URL, { method: "POST", body: body })
      .then(function (res) {
        if (!res.ok) throw new Error("Webhook returned status " + res.status + ".");
        return res.text();
      })
      .then(function (text) { return normalise(JSON.parse(text)); });
  }

  function setBusy(busy) {
    sendBtn.disabled = busy;
    input.disabled = busy;
    if (!busy) input.focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;

    if (!currentFile) {
      addMessage("Please upload a contract PDF before asking a question.", "bot", "notice");
      return;
    }
    if (!WEBHOOK_URL || WEBHOOK_URL.indexOf("http") !== 0) {
      addMessage("Webhook URL is not configured. Set WEBHOOK_URL at the top of app.js.", "bot", "notice error-msg");
      return;
    }

    addMessage(text, "user");
    input.value = "";
    setBusy(true);
    var typing = addTyping();

    askWebhook(currentFile, text)
      .then(function (data) { typing.remove(); addAnswer(data); })
      .catch(function (err) {
        typing.remove();
        addMessage("Sorry, something went wrong: " + err.message, "bot", "notice error-msg");
      })
      .then(function () { setBusy(false); });
  });
})();
