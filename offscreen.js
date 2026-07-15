// offscreen.js — offscreen document
// 在独立的 offscreen document 中执行剪贴板写入，绕过页面的事件拦截

/**
 * 将文本写入系统剪贴板
 * @param {string} text 要复制的文本
 * @returns {Promise<boolean>}
 */
async function copyTextToClipboard(text) {
  await navigator.clipboard.writeText(text);
  return true;
}

// 监听来自 service worker 的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target === 'offscreen' && message.type === 'copy-to-clipboard' && typeof message.text === 'string') {
    copyTextToClipboard(message.text)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    // 返回 true 表示异步响应
    return true;
  }
});
