document.addEventListener('DOMContentLoaded', () => {
    // ===== DOM REFS =====
    const messagesContainer = document.getElementById('messagesContainer');
    const welcomeScreen = document.getElementById('welcomeScreen');
    const userInput = document.getElementById('userInput');
    const sendBtn = document.getElementById('sendBtn');
    const charCounter = document.getElementById('charCounter');
    const clearChatBtn = document.getElementById('clearChat');
    const exportChatBtn = document.getElementById('exportChat');
    const newChatBtn = document.getElementById('newChatBtn');
    const themeToggle = document.getElementById('themeToggle');
    const toast = document.getElementById('toast');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('sidebar');
    const toggleSidebar = document.getElementById('toggleSidebar');

    let messageCount = 0;
    let isProcessing = false;

    // ===== INIT =====
    updateCharCounter();
    userInput.focus();

    // ===== EVENT LISTENERS =====
    sendBtn.addEventListener('click', sendMessage);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    userInput.addEventListener('input', updateCharCounter);

    clearChatBtn.addEventListener('click', clearChat);
    exportChatBtn.addEventListener('click', exportChat);
    newChatBtn.addEventListener('click', resetChat);

    themeToggle.addEventListener('click', toggleTheme);

    mobileMenuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
    toggleSidebar.addEventListener('click', () => sidebar.classList.toggle('open'));

    // Close sidebar on outside click (mobile)
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
            if (!sidebar.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        }
    });

    // Quick suggestions
    document.querySelectorAll('.suggestion-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            userInput.value = btn.dataset.msg;
            updateCharCounter();
            sendMessage();
        });
    });

    // Auto-resize textarea
    userInput.addEventListener('input', () => {
        userInput.style.height = 'auto';
        userInput.style.height = Math.min(userInput.scrollHeight, 150) + 'px';
        updateCharCounter();
    });

    // ===== CORE FUNCTIONS =====
    async function sendMessage() {
        const message = userInput.value.trim();
        if (!message || isProcessing) return;

        isProcessing = true;
        sendBtn.disabled = true;
        userInput.disabled = true;

        // Hide welcome screen
        if (welcomeScreen) welcomeScreen.style.display = 'none';

        // Add user message
        addMessage(message, 'user');
        userInput.value = '';
        userInput.style.height = 'auto';
        updateCharCounter();

        // Show typing indicator
        const typingElement = showTypingIndicator();

        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message })
            });

            typingElement.remove();

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Server error');
            }

            const data = await response.json();
            if (data.error) throw new Error(data.error);

            addMessage(data.reply, 'bot');

        } catch (error) {
            if (typingElement.parentNode) typingElement.remove();
            addMessage(`❌ ${error.message}`, 'bot');
            showToast('Error: ' + error.message, 'error');
        } finally {
            isProcessing = false;
            sendBtn.disabled = false;
            userInput.disabled = false;
            userInput.focus();
        }
    }

    function addMessage(text, sender) {
        const wrapper = document.createElement('div');
        wrapper.className = `message ${sender}`;

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = sender === 'bot' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';

        const contentWrapper = document.createElement('div');
        contentWrapper.className = 'message-content-wrapper';

        const content = document.createElement('div');
        content.className = 'message-content';
        content.innerHTML = formatMessage(text);

        const time = document.createElement('div');
        time.className = 'message-time';
        time.textContent = getTime();

        const actions = document.createElement('div');
        actions.className = 'message-actions';
        actions.innerHTML = `
            <button onclick="copyMessage(this)" title="Copy"><i class="fas fa-copy"></i></button>
        `;

        contentWrapper.appendChild(content);
        contentWrapper.appendChild(time);
        if (sender === 'bot') contentWrapper.appendChild(actions);
        wrapper.appendChild(avatar);
        wrapper.appendChild(contentWrapper);

        messagesContainer.appendChild(wrapper);
        scrollToBottom();

        messageCount++;
    }

    function formatMessage(text) {
        // Convert markdown-like syntax
        let formatted = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');

        // Code blocks
        formatted = formatted.replace(/```([\s\S]*?)```/g, (match, code) => {
            return `<pre><code>${code.trim()}</code></pre>`;
        });

        return formatted;
    }

    function showTypingIndicator() {
        const wrapper = document.createElement('div');
        wrapper.className = 'message bot';
        wrapper.id = 'typingIndicator';

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = '<i class="fas fa-robot"></i>';

        const contentWrapper = document.createElement('div');
        contentWrapper.className = 'message-content-wrapper';

        const indicator = document.createElement('div');
        indicator.className = 'typing-indicator';
        indicator.innerHTML = '<span></span><span></span><span></span>';

        contentWrapper.appendChild(indicator);
        wrapper.appendChild(avatar);
        wrapper.appendChild(contentWrapper);

        messagesContainer.appendChild(wrapper);
        scrollToBottom();
        return wrapper;
    }

    function scrollToBottom() {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function getTime() {
        const now = new Date();
        return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function updateCharCounter() {
        const count = userInput.value.length;
        const max = userInput.maxLength;
        charCounter.textContent = `${count}/${max}`;
        charCounter.style.color = count > max * 0.9 ? '#ff6b6b' : '';
    }

    // ===== UTILITY FUNCTIONS =====
    function clearChat() {
        if (messageCount === 0) {
            showToast('No messages to clear', 'error');
            return;
        }
        if (confirm('Clear all messages?')) {
            messagesContainer.innerHTML = `
                <div class="welcome-screen" id="welcomeScreen">
                    <div class="welcome-icon"><i class="fas fa-robot"></i></div>
                    <h2>How can I help you today?</h2>
                    <p>I'm here to assist with any questions you have</p>
                    <div class="quick-suggestions">
                        <button class="suggestion-btn" data-msg="What is AI?">🤖 What is AI?</button>
                        <button class="suggestion-btn" data-msg="Tell me a fun fact">💡 Fun fact</button>
                        <button class="suggestion-btn" data-msg="Help me with coding">💻 Coding help</button>
                        <button class="suggestion-btn" data-msg="Explain quantum physics simply">🔬 Quantum physics</button>
                    </div>
                </div>
            `;
            // Re-attach suggestion listeners
            document.querySelectorAll('.suggestion-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    userInput.value = btn.dataset.msg;
                    updateCharCounter();
                    sendMessage();
                });
            });
            messageCount = 0;
            showToast('Chat cleared!', 'success');
        }
    }

    function resetChat() {
        clearChat();
        sidebar.classList.remove('open');
    }

    function exportChat() {
        const messages = messagesContainer.querySelectorAll('.message');
        if (messages.length === 0) {
            showToast('No messages to export', 'error');
            return;
        }

        let text = '=== AI Chat Export ===\n';
        text += `Exported: ${new Date().toLocaleString()}\n\n`;

        messages.forEach(msg => {
            const sender = msg.classList.contains('user') ? 'You' : 'AI';
            const content = msg.querySelector('.message-content').textContent;
            const time = msg.querySelector('.message-time')?.textContent || '';
            text += `[${sender}] ${time}\n${content}\n\n`;
        });

        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-export-${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);

        showToast('Chat exported!', 'success');
    }

    function toggleTheme() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
        themeToggle.innerHTML = isDark ? '<i class="fas fa-moon"></i> Dark Mode' : '<i class="fas fa-sun"></i> Light Mode';
        showToast(isDark ? '☀️ Light mode' : '🌙 Dark mode', 'success');
    }

    function showToast(message, type = 'success') {
        toast.textContent = message;
        toast.className = 'toast ' + type;
        toast.classList.add('show');
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // ===== GLOBAL FUNCTIONS (for inline onclick) =====
    window.copyMessage = function(btn) {
        const content = btn.closest('.message-content-wrapper').querySelector('.message-content');
        const text = content.textContent;
        navigator.clipboard.writeText(text).then(() => {
            showToast('Copied to clipboard!', 'success');
        }).catch(() => {
            // Fallback
            const range = document.createRange();
            range.selectNode(content);
            window.getSelection().removeAllRanges();
            window.getSelection().addRange(range);
            document.execCommand('copy');
            showToast('Copied!', 'success');
        });
    };
});