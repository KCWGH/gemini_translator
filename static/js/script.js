let currentSource = 'ko';
let currentTarget = 'uk';

const langSwitch = document.getElementById('langSwitch');
const btnTranslate = document.getElementById('btnTranslate');
const sourceText = document.getElementById('sourceText');
const loader = document.getElementById('loader');
const results = document.getElementById('results');
const translatedText = document.getElementById('translatedText');
const verificationText = document.getElementById('verificationText');
const targetLabel = document.getElementById('targetLabel');

// Setup language toggle
langSwitch.addEventListener('click', (e) => {
    const option = e.target.closest('.lang-option');
    if (!option || option.classList.contains('active')) return;

    document.querySelectorAll('.lang-option').forEach(opt => opt.classList.remove('active'));
    option.classList.add('active');

    currentSource = option.dataset.source;
    currentTarget = option.dataset.target;

    if (currentSource === 'ko') {
        langSwitch.classList.remove('uk-to-ko');
        targetLabel.textContent = '우크라이나어 (UKR)';
    } else {
        langSwitch.classList.add('uk-to-ko');
        targetLabel.textContent = '한국어 (KOR)';
    }
});

// Translation Logic
btnTranslate.addEventListener('click', async () => {
    const text = sourceText.value.trim();
    if (!text) return;

    // UI state: loading
    btnTranslate.disabled = true;
    loader.style.display = 'block';
    results.style.display = 'none';

    try {
        const response = await fetch('translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                text: text,
                source_lang: currentSource,
                target_lang: currentTarget
            })
        });

        if (!response.ok) throw new Error('번역 요청에 실패했습니다.');

        const data = await response.json();

        translatedText.textContent = data.translated_text;
        verificationText.textContent = data.verification_text;

        loader.style.display = 'none';
        results.style.display = 'flex';
    } catch (error) {
        alert('번역 중 오류가 발생했습니다: ' + error.message);
        loader.style.display = 'none';
    } finally {
        btnTranslate.disabled = false;
    }
});

// Copy to Clipboard with Fallback for non-HTTPS
window.copyToClipboard = (elementId) => {
    const text = document.getElementById(elementId).textContent;

    const showFeedback = () => {
        const btn = document.activeElement;
        const originalSvg = btn.innerHTML;
        btn.innerHTML = '<svg viewBox="0 0 24 24" style="fill:#27ae60"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>';
        setTimeout(() => {
            btn.innerHTML = originalSvg;
        }, 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showFeedback();
        }).catch(err => {
            console.error('Modern copy failed', err);
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }

    function fallbackCopy(textToCopy) {
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        textArea.style.top = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            showFeedback();
        } catch (err) {
            console.error('Fallback copy failed', err);
        }
        document.body.removeChild(textArea);
    }
};

// Share to Telegram
window.shareToTelegram = (elementId) => {
    const text = document.getElementById(elementId).textContent;
    const url = `https://t.me/share/url?url=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
};
