// background.js — service worker
// 负责 offscreen document 的创建和剪贴板写入调度

let offscreenCreation = null;

/**
 * 确保 offscreen document 已创建
 * 如果已存在则跳过，避免重复创建
 */
async function ensureOffscreenDocument() {
  const url = chrome.runtime.getURL('offscreen.html');
  if (chrome.runtime.getContexts) {
    const contexts = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [url] });
    if (contexts.length) return;
  }
  if (offscreenCreation) return offscreenCreation;
  offscreenCreation = chrome.offscreen.createDocument({
      url: chrome.runtime.getURL('offscreen.html'),
      reasons: ['CLIPBOARD'],
      justification: '需要通过 offscreen document 写入剪贴板'
    }).catch((error) => { if (!String(error?.message).includes('already exists')) throw error; })
    .finally(() => { offscreenCreation = null; });
  return offscreenCreation;
}

/**
 * 处理来自 content script 的剪贴板请求
 * 通过 offscreen document 执行实际的写入操作
 */
async function handleClipboardRequest(text) {
  await ensureOffscreenDocument();
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { target: 'offscreen', type: 'copy-to-clipboard', text },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (response && response.success) {
          resolve(true);
        } else {
          reject(new Error(response ? response.error : '未知错误'));
        }
      }
    );
  });
}

// 监听来自 content script 的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'copy-via-offscreen' && sender.tab && typeof message.text === 'string' && message.text.length <= 20000) {
    handleClipboardRequest(message.text)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    // 返回 true 表示异步响应
    return true;
  }
});
