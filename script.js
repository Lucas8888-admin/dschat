document.addEventListener('DOMContentLoaded', () => {
    // ===== 元素引用（新增联网搜索开关）=====
    const apiKeyInput = document.getElementById('apiKeyInput');
    const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
    const modelSelect = document.getElementById('modelSelect');
    const webSearchToggle = document.getElementById('webSearchToggle'); // 新增
    const chatHistory = document.getElementById('chatHistory');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const historyList = document.getElementById('historyList');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    const themeToggle = document.getElementById('themeToggle');
    const welcomeMessage = document.querySelector('.welcome-message');

    // ===== 状态管理（新增联网搜索状态）=====
    let apiKey = localStorage.getItem('deepseek_api_key') || '';
    let currentModel = localStorage.getItem('deepseek_model') || 'deepseek-chat';
    let webSearchEnabled = localStorage.getItem('deepseek_web_search') === 'true'; // 新增
    let conversations = JSON.parse(localStorage.getItem('deepseek_conversations') || '[]');
    let currentConversationId = null;
    let isLoading = false;
    let hasShownWebSearchNotice = false; // 避免重复添加系统消息

    // ===== 初始化（新增开关状态）=====
    initTheme();
    initModel();
    initWebSearchToggle(); // 新增
    initApiKeyStatus();
    renderHistoryList();

    // ===== 事件绑定（新增开关事件）=====
    saveApiKeyBtn.addEventListener('click', saveApiKey);
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keydown', handleKeyDown);
    messageInput.addEventListener('input', adjustTextareaHeight);
    modelSelect.addEventListener('change', changeModel);
    webSearchToggle.addEventListener('change', toggleWebSearch); // 新增
    clearHistoryBtn.addEventListener('click', clearHistory);
    themeToggle.addEventListener('click', toggleTheme);

    // ===== 新增：联网搜索开关初始化 =====
    function initWebSearchToggle() {
        webSearchToggle.checked = webSearchEnabled;
        
        // 首次开启时添加系统提示（仅当前会话）
        if (webSearchEnabled && !hasShownWebSearchNotice) {
            addSystemMessage();
            hasShownWebSearchNotice = true;
        }
    }

    // ===== 新增：切换联网搜索 =====
    function toggleWebSearch() {
        webSearchEnabled = webSearchToggle.checked;
        localStorage.setItem('deepseek_web_search', webSearchEnabled.toString());
        
        if (webSearchEnabled && !hasShownWebSearchNotice) {
            // 添加系统提示消息
            addSystemMessage();
            hasShownWebSearchNotice = true;
            
            // 显示友好提示横幅
            showStatus(
                'ℹ️ 网页版不支持实时搜索。此开关仅添加免责声明，所有回答基于模型训练数据（截至2024年）。',
                'info',
                8000
            );
        }
    }

    // ===== 新增：添加系统提示消息 =====
    function addSystemMessage() {
        const systemMsg = `【重要提示】您已开启"联网搜索"模式，但当前网页版不支持实时联网功能。所有回答均基于模型训练数据（截至2024年）。如需实时信息，请使用 DeepSeek 官方客户端（官网/APP）。`;
        
        // 移除欢迎消息（如果存在）
        if (welcomeMessage && welcomeMessage.parentNode === chatHistory) {
            chatHistory.removeChild(welcomeMessage);
        }
        
        // 创建系统消息元素
        const msgEl = document.createElement('div');
        msgEl.className = 'message system-message';
        msgEl.innerHTML = `<strong>🌐 联网搜索说明</strong><br>${escapeHtml(systemMsg)}`;
        chatHistory.prepend(msgEl); // 插入到顶部
        scrollToBottom();
    }

    // ===== 原有函数（仅修改 sendMessage 添加免责声明）=====
    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeButton(savedTheme);
    }

    function updateThemeButton(theme) {
        themeToggle.innerHTML = theme === 'dark' 
            ? '☀️ 浅色模式' 
            : '🌙 深色模式';
    }

    function initModel() {
        modelSelect.value = currentModel;
    }

    function initApiKeyStatus() {
        if (apiKey) {
            apiKeyInput.value = '';
            apiKeyInput.placeholder = '密钥已保存 ✓ 点击可重新设置';
            apiKeyInput.style.borderColor = '#4caf50';
            apiKeyInput.style.backgroundColor = 'rgba(76, 175, 80, 0.08)';
            enableChatFeatures();
            
            if (welcomeMessage) {
                welcomeMessage.innerHTML = `
                    <div class="welcome-icon">✅</div>
                    <h2>API 密钥已就绪</h2>
                    <p>开始输入您的问题吧！</p>
                    <div class="security-note">
                        🔒 密钥安全存储在您的浏览器中
                    </div>
                    <div class="web-search-note">
                        <strong>ℹ️ 联网搜索说明</strong><br>
                        当前网页版 <span class="highlight">不支持</span> 实时联网搜索功能。<br>
                        如需使用联网搜索，请访问 <a href="https://deepseek.com" target="_blank" rel="noopener">DeepSeek 官方客户端</a>。
                    </div>
                `;
            }
        }
    }

    function enableChatFeatures() {
        messageInput.disabled = false;
        messageInput.placeholder = '输入消息... (回车发送，Shift+Enter换行)';
        sendBtn.disabled = false;
        clearHistoryBtn.disabled = conversations.length > 0 ? false : true;
        messageInput.focus();
    }

    function disableChatFeatures() {
        messageInput.disabled = true;
        sendBtn.disabled = true;
        clearHistoryBtn.disabled = true;
    }

    // ===== API 密钥处理（保持不变）=====
    function saveApiKey() {
        const rawKey = apiKeyInput.value.trim();
        if (!rawKey || !rawKey.startsWith('sk-')) {
            showErrorBanner('❌ 无效密钥：必须以 "sk-" 开头（请从 DeepSeek Platform 复制完整密钥）');
            apiKeyInput.focus();
            return;
        }
        const cleanKey = rawKey.replace(/\s+/g, '');
        apiKey = cleanKey;
        localStorage.setItem('deepseek_api_key', cleanKey);
        
        apiKeyInput.value = '✅ 已保存！';
        apiKeyInput.style.borderColor = '#4caf50';
        apiKeyInput.style.backgroundColor = 'rgba(76, 175, 80, 0.15)';
        apiKeyInput.disabled = true;
        
        showStatus('🔑 API 密钥已安全保存！所有请求直连 DeepSeek 官方 API', 'success', 6000);
        enableChatFeatures();
        
        if (welcomeMessage) {
            welcomeMessage.innerHTML = `
                <div class="welcome-icon">✨</div>
                <h2>准备就绪！</h2>
                <p>开始与 DeepSeek AI 对话吧</p>
                <div class="security-note">
                    🔒 您的密钥仅存储在本地浏览器
                </div>
                <div class="web-search-note">
                    <strong>ℹ️ 联网搜索说明</strong><br>
                    当前网页版 <span class="highlight">不支持</span> 实时联网搜索功能。<br>
                    如需使用联网搜索，请访问 <a href="https://deepseek.com" target="_blank" rel="noopener">DeepSeek 官方客户端</a>。
                </div>
            `;
        }
        
        setTimeout(() => {
            apiKeyInput.disabled = false;
            apiKeyInput.value = '';
            apiKeyInput.style.borderColor = '';
            apiKeyInput.style.backgroundColor = '';
            apiKeyInput.placeholder = '密钥已保存 ✓ 点击可重新设置';
            apiKeyInput.focus();
        }, 3000);
    }

    function changeModel() {
        currentModel = modelSelect.value;
        localStorage.setItem('deepseek_model', currentModel);
        showStatus(`🔄 已切换模型: ${currentModel}`, 'info', 3000);
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const newTheme = current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeButton(newTheme);
        showStatus(newTheme === 'dark' ? '🌙 已切换至深色模式' : '☀️ 已切换至浅色模式', 'info', 2500);
    }

    // ===== 消息处理（保持不变）=====
    function handleKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isLoading && !messageInput.disabled) {
                sendMessage();
            }
        }
    }

    function adjustTextareaHeight() {
        messageInput.style.height = 'auto';
        const newHeight = Math.min(messageInput.scrollHeight, 200);
        messageInput.style.height = newHeight + 'px';
    }

    async function sendMessage() {
        const message = messageInput.value.trim();
        if (!message || !apiKey || isLoading) return;
        
        isLoading = true;
        const originalBtnText = sendBtn.innerHTML;
        sendBtn.disabled = true;
        sendBtn.innerHTML = '<div class="loading"></div>';
        
        // 添加用户消息（保持不变）
        addMessage(message, 'user');
        messageInput.value = '';
        adjustTextareaHeight();
        
        // 添加加载指示器
        const loadingEl = document.createElement('div');
        loadingEl.className = 'message assistant';
        loadingEl.innerHTML = '<div class="loading"></div>';
        chatHistory.appendChild(loadingEl);
        scrollToBottom();
        
        try {
            // ===== 关键：如果开启联网搜索，添加免责声明到上下文 =====
            let apiMessage = message;
            if (webSearchEnabled) {
                apiMessage = `[联网搜索模式] 请基于你的训练数据（截至2024年）回答，并在开头注明：【注：当前环境不支持实时搜索，信息可能非最新】\n\n用户问题：${message}`;
            }
            
            const response = await callDeepSeekAPI(apiMessage);
            
            chatHistory.removeChild(loadingEl);
            addMessage(response, 'assistant');
            saveConversation(message, response);
            
        } catch (error) {
            if (loadingEl.parentNode) {
                chatHistory.removeChild(loadingEl);
            }
            const errorMsg = error.message || 'API 调用失败，请检查密钥或网络';
            addMessage(`❌ 错误: ${errorMsg}`, 'assistant');
            showErrorBanner(`API 请求失败: ${errorMsg}`);
            console.error('DeepSeek API Error:', error);
        } finally {
            sendBtn.disabled = false;
            sendBtn.innerHTML = originalBtnText;
            isLoading = false;
        }
    }

    async function callDeepSeekAPI(message) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);
        
        try {
            const response = await fetch('https://api.deepseek.com/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: currentModel,
                    messages: [{ role: 'user', content: message }],
                    stream: false
                }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.error?.message || errorMessage;
                } catch (e) {
                    try {
                        const text = await response.text();
                        if (text.includes('invalid_api_key')) {
                            errorMessage = 'API 密钥无效或已过期，请重新设置';
                        }
                    } catch {}
                }
                throw new Error(errorMessage);
            }
            
            const data = await response.json();
            return data.choices[0].message.content || '（无回复内容）';
        } catch (error) {
            if (error.name === 'AbortError') {
                throw new Error('请求超时（30秒），请检查网络连接');
            }
            throw error;
        }
    }

    function addMessage(content, role) {
        if (welcomeMessage && welcomeMessage.parentNode === chatHistory) {
            chatHistory.removeChild(welcomeMessage);
        }
        
        const msgEl = document.createElement('div');
        msgEl.className = `message ${role}`;
        msgEl.textContent = content;
        chatHistory.appendChild(msgEl);
        scrollToBottom();
    }

    function scrollToBottom() {
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    // ===== 对话历史管理（保持不变）=====
    function saveConversation(userMsg, aiMsg) {
        const now = Date.now();
        const title = userMsg.substring(0, 40) + (userMsg.length > 40 ? '...' : '');
        
        if (!currentConversationId || !conversations.some(c => c.id === currentConversationId)) {
            const newConv = {
                id: now.toString(),
                title: title,
                messages: [
                    { role: 'user', content: userMsg, time: now },
                    { role: 'assistant', content: aiMsg, time: now }
                ],
                lastUpdate: now
            };
            conversations.unshift(newConv);
            currentConversationId = newConv.id;
        } else {
            const conv = conversations.find(c => c.id === currentConversationId);
            if (conv) {
                conv.messages.push(
                    { role: 'user', content: userMsg, time: now },
                    { role: 'assistant', content: aiMsg, time: now }
                );
                conv.lastUpdate = now;
                conv.title = conversations[0].messages[0].content.substring(0, 40) + '...';
                conversations = conversations.filter(c => c.id !== currentConversationId);
                conversations.unshift(conv);
            }
        }
        
        localStorage.setItem('deepseek_conversations', JSON.stringify(conversations));
        renderHistoryList();
        clearHistoryBtn.disabled = false;
    }

    function renderHistoryList() {
        historyList.innerHTML = '';
        
        if (conversations.length === 0) {
            historyList.innerHTML = '<div class="empty-history">📭 暂无对话历史</div>';
            clearHistoryBtn.disabled = true;
            return;
        }
        
        conversations.forEach(conv => {
            const item = document.createElement('div');
            item.className = `history-item ${conv.id === currentConversationId ? 'active' : ''}`;
            item.innerHTML = `
                <span class="title">${escapeHtml(conv.title)}</span>
                <span class="preview">${new Date(conv.lastUpdate).toLocaleString('zh-CN', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                })}</span>
            `;
            item.addEventListener('click', () => loadConversation(conv.id));
            historyList.appendChild(item);
        });
    }

    function loadConversation(id) {
        const conv = conversations.find(c => c.id === id);
        if (!conv) return;
        
        currentConversationId = id;
        chatHistory.innerHTML = '';
        
        conv.messages.forEach(msg => {
            addMessage(msg.content, msg.role);
        });
        
        renderHistoryList();
        setTimeout(scrollToBottom, 100);
    }

    function clearHistory() {
        if (!confirm('⚠️ 确定清空所有对话历史？此操作不可恢复！')) return;
        
        conversations = [];
        currentConversationId = null;
        localStorage.removeItem('deepseek_conversations');
        
        chatHistory.innerHTML = '';
        if (!welcomeMessage.parentNode) {
            chatHistory.appendChild(welcomeMessage.cloneNode(true));
        }
        
        renderHistoryList();
        clearHistoryBtn.disabled = true;
        showStatus('✅ 对话历史已清空', 'success', 3000);
    }

    // ===== UI 反馈系统（保持不变）=====
    function showStatus(message, type = 'info', duration = 3000) {
        const oldBanner = document.querySelector('.status-banner');
        if (oldBanner) oldBanner.remove();
        
        const banner = document.createElement('div');
        banner.className = `status-banner ${type}`;
        banner.style.cssText = `
            position: fixed;
            top: 16px;
            left: 50%;
            transform: translateX(-50%);
            padding: 14px 28px;
            border-radius: 14px;
            color: white;
            font-weight: 600;
            box-shadow: 0 6px 20px rgba(0,0,0,0.25);
            z-index: 100000;
            max-width: 90%;
            text-align: center;
            animation: slideDown 0.4s, fadeOut ${duration - 500}ms ${duration - 500}ms forwards;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        `;
        banner.innerHTML = `<span style="display:inline-block; animation: pulse 2s infinite;">${escapeHtml(message)}</span>`;
        document.body.appendChild(banner);
        
        setTimeout(() => {
            if (banner.parentNode) {
                banner.style.opacity = '0';
                banner.style.transform = 'translate(-50%, -20px)';
                setTimeout(() => {
                    if (banner.parentNode) banner.remove();
                }, 500);
            }
        }, duration);
    }

    function showErrorBanner(message) {
        const oldErr = document.querySelector('.input-error');
        if (oldErr) oldErr.remove();
        
        const errorEl = document.createElement('div');
        errorEl.className = 'input-error';
        errorEl.textContent = message;
        apiKeyInput.parentNode.appendChild(errorEl);
        
        setTimeout(() => {
            if (errorEl.parentNode) {
                errorEl.style.opacity = '0';
                errorEl.style.transition = 'opacity 0.5s';
                setTimeout(() => {
                    if (errorEl.parentNode) errorEl.remove();
                }, 500);
            }
        }, 5000);
    }

    // ===== 工具函数（保持不变）=====
    function escapeHtml(unsafe) {
        if (typeof unsafe !== 'string') return String(unsafe);
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});