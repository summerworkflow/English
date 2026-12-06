// tutor.js (Final Corrected Version with Logging)

let wordList = [];
let currentIndex = -1;
let currentMode = null;
let isPlaying = false;

function initTutorEventListeners() {
    document.getElementById('wordlist-upload').addEventListener('change', handleFileUpload);
    document.getElementById('review-mode-btn').addEventListener('click', () => setMode('review'));
    document.getElementById('test-mode-btn').addEventListener('click', () => setMode('test'));
    document.getElementById('reset-btn').addEventListener('click', resetToInitialState);
    document.getElementById('next-word-btn').addEventListener('click', loadNextWord);
    
    // --- MODIFICATION START ---
    // Added a log directly inside the event listener to ensure the click is registered.
    document.getElementById('check-answer-btn').addEventListener('click', () => {
        console.log("--- [LOG] 'Check Answer' button clicked. ---");
        checkAnswer();
    });
    // --- MODIFICATION END ---
    
    document.getElementById('delete-btn').addEventListener('click', handleDeleteLetter);
    document.getElementById('clear-all-btn').addEventListener('click', handleClearAll);
    document.getElementById('replay-review-btn').addEventListener('click', replayCurrentWord);
    document.getElementById('replay-test-btn').addEventListener('click', replayTestAudio);
    document.getElementById('show-answer-btn').addEventListener('click', showAnswer);
    createLetterKeyboard();
}

function parseWordList(text) {
    if (/^PK(?:\x03\x04|\x05\x06|\x07\x08)/.test(text)) {
        throw new Error('这个文件是 Office 文档或压缩包，请重新选择 TXT 或 CSV 词表。只修改文件后缀无法转换格式。');
    }
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD]/.test(text)) {
        throw new Error('无法读取词表文字，请将原词表另存为 UTF-8 编码的 TXT 或 CSV 文件后重试。');
    }

    const entries = [];
    const lines = text.split(/\r\n|\r|\n/);
    for (let index = 0; index < lines.length; index++) {
        const line = lines[index].trim();
        if (!line || line.startsWith('#')) continue;

        const [word, phonetic = '', translation = '', breakdown = ''] = line.split(/[,，]/).map(part => part.trim());
        if (!word) throw new Error('第 ' + (index + 1) + ' 行缺少单词。');
        const components = [];
        for (const pair of breakdown.split('|')) {
            if (!pair.trim()) continue;
            const separator = pair.indexOf(':');
            const grapheme = pair.slice(0, separator).trim();
            if (separator < 1 || !grapheme) {
                throw new Error('第 ' + (index + 1) + ' 行的拼读拆分格式有误，请使用“字形:音素”，多组之间用 | 分隔。');
            }
            components.push({ grapheme, phoneme: pair.slice(separator + 1).trim() });
        }
        if (!components.length) {
            throw new Error('第 ' + (index + 1) + ' 行缺少拼读拆分，请检查第 4 列。');
        }
        entries.push({ word, phonetic, translation, components });
    }
    if (!entries.length) throw new Error('词表中没有单词，请检查文件后重新选择。');
    return entries;
}

function handleFileUpload(event) {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;

    function rejectFile(message) {
        input.value = '';
        alert(message);
    }
    if (/\.docx?$/i.test(file.name)) {
        rejectFile('你选择的是 Word 文档，请重新选择 TXT 或 CSV 词表。');
        return;
    }
    if (!/\.(txt|csv)$/i.test(file.name)) {
        rejectFile('请选择 TXT 或 CSV 格式的词表。');
        return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
        if (input.files[0] === file) rejectFile('文件读取失败，请重新选择词表。');
    };
    reader.onload = () => {
        if (input.files[0] !== file) return;
        try {
            wordList = parseWordList(reader.result);
        } catch (error) {
            rejectFile(error.message);
            return;
        }
        updateUIVisibility('modeSelection');
        alert('成功加载 ' + wordList.length + ' 个单词!');
    };
    reader.readAsText(file, 'UTF-8');
}

function setMode(mode) {
    currentMode = mode;
    currentIndex = -1;
    updateUIVisibility(mode);
    loadNextWord();
}

function loadNextWord() {
    if (isPlaying) return;
    currentIndex++;
    if (currentIndex >= wordList.length) {
        alert("列表已完成！");
        currentIndex = 0;
    }
    const entry = wordList[currentIndex];
    if (!entry) return;
    const components = entry.components;
    document.getElementById('next-word-btn').disabled = true;
    document.getElementById('check-answer-btn').disabled = true;
    if (currentMode === 'review') {
        if (components) startReviewSequence(entry, components);
        else { alert(`单词 "${entry.word}"缺少拆分信息，已跳过。`); loadNextWord(); }
    } else if (currentMode === 'test') {
        if (components) startTestSequence(entry, components);
        else { alert(`单词 "${entry.word}"缺少拆分信息，已跳过。`); loadNextWord(); }
    }
}

async function startReviewSequence(entry, components) {
    const reviewDisplay = document.getElementById('review-display');
    reviewDisplay.innerHTML = '';
    const wordDisplayContainer = document.createElement('div');
    wordDisplayContainer.className = 'word-display';
    let componentCounter = 0;
    const createBlock = (grapheme, phoneme, isComponent) => {
        const block = document.createElement('div');
        block.className = 'phoneme-block';
        if (isComponent) {
            block.dataset.componentIndex = componentCounter++;
        }
        const graphemeEl = document.createElement('div');
        graphemeEl.className = 'grapheme';
        let graphemeHTML = '';
        let tempSounding = '';
        for (let i = 0; i < grapheme.length; i++) {
            const char = grapheme[i];
            if (char === '_') continue;
            if (i + 1 < grapheme.length && grapheme[i + 1] === '_') {
                if (tempSounding) {
                    graphemeHTML += `<span class="grapheme-part sounding">${tempSounding}</span>`;
                    tempSounding = '';
                }
                graphemeHTML += `<span class="grapheme-part silent">${char}</span>`;
            } else {
                tempSounding += char;
            }
        }
        if (tempSounding) {
            graphemeHTML += `<span class="grapheme-part sounding">${tempSounding}</span>`;
        }
        graphemeEl.innerHTML = graphemeHTML;
        const phonemeEl = document.createElement('div');
        phonemeEl.className = 'phoneme-shape';
        if (!phoneme && isComponent) {
            phonemeEl.classList.add('silent-marker');
        } else {
            phonemeEl.textContent = phoneme ? `/${phoneme}/` : '';
        }
        block.appendChild(graphemeEl);
        block.appendChild(phonemeEl);
        wordDisplayContainer.appendChild(block);
    };
    let charIndex = 0;
    const fullWord = entry.word;
    components.forEach(comp => {
        const graphemeForSearch = comp.grapheme.replace(/_/g, '');
        const graphemeStartIndex = fullWord.toLowerCase().indexOf(graphemeForSearch.toLowerCase(), charIndex);
        if (graphemeStartIndex > charIndex) {
            const missingPart = fullWord.substring(charIndex, graphemeStartIndex);
            createBlock(missingPart, null, false);
        }
        createBlock(comp.grapheme, comp.phoneme, true);
        charIndex = graphemeStartIndex + graphemeForSearch.length;
    });
    if (charIndex < fullWord.length) {
        const remainingPart = fullWord.substring(charIndex);
        createBlock(remainingPart, null, false);
    }
    const finalPhoneticEl = document.createElement('div');
    finalPhoneticEl.id = 'review-final-phonetic';
    const translationEl = document.createElement('div');
    translationEl.id = 'review-translation';
    reviewDisplay.appendChild(wordDisplayContainer);
    reviewDisplay.appendChild(finalPhoneticEl);
    reviewDisplay.appendChild(translationEl);
    await replayCurrentWord();
}

async function replayCurrentWord() {
    if (isPlaying || currentIndex < 0) return;
    const entry = wordList[currentIndex];
    const components = entry.components;
    const wordDisplayContainer = document.querySelector('.word-display');
    if (wordDisplayContainer) wordDisplayContainer.classList.remove('final-reveal');
    const translationEl = document.getElementById('review-translation');
    const finalPhoneticEl = document.getElementById('review-final-phonetic');
    if (translationEl) translationEl.classList.remove('visible');
    if (finalPhoneticEl) finalPhoneticEl.classList.remove('visible');
    document.getElementById('next-word-btn').disabled = true;
    await playSequence(components, true, entry.word);
    if (finalPhoneticEl) {
        finalPhoneticEl.textContent = entry.phonetic || '';
        finalPhoneticEl.classList.add('visible');
    }
    if (translationEl) {
        translationEl.textContent = entry.translation || '';
        translationEl.classList.add('visible');
    }
    document.getElementById('next-word-btn').disabled = false;
}

async function startTestSequence(entry, components) {
    const testDisplay = document.querySelector('.display-boxes-container');
    testDisplay.innerHTML = '';
    for (let i = 0; i < entry.word.length; i++) {
        const box = document.createElement('div');
        box.className = 'display-box';
        testDisplay.appendChild(box);
    }
    handleClearAll();
    document.getElementById('next-word-btn').disabled = true;
    document.getElementById('show-answer-btn').disabled = true;
    await replayTestAudio();
    document.getElementById('check-answer-btn').disabled = false;
    document.getElementById('show-answer-btn').disabled = false;
}

const phonemeAliasMap = {
    'e': 'ɛ', 'a': 'æ', 'i': 'ɪ', 'o': 'ɒ', 'u': 'ʌ'
};

async function replayTestAudio() {
    if (isPlaying || currentIndex < 0) return;
    const entry = wordList[currentIndex];
    isPlaying = true;
    document.getElementById('replay-test-btn').disabled = true;
    for (const component of entry.components) {
        if (component.phoneme) {
            let phonemeToPlay = phonemeAliasMap[component.phoneme] || component.phoneme;
            await playLocalAudio(`/${phonemeToPlay}/`);
        }
        await new Promise(resolve => setTimeout(resolve, 50));
    }
    await new Promise(resolve => playAudio(entry.word, resolve));
    isPlaying = false;
    document.getElementById('replay-test-btn').disabled = false;
}

async function playSequence(components, playFullWord, word) {
    if (isPlaying) return;
    isPlaying = true;
    for (let i = 0; i < components.length; i++) {
        const component = components[i];
        const block = document.querySelector(`.phoneme-block[data-component-index="${i}"]`);
        if (block) block.classList.add('highlight');
        if (component.phoneme) {
            let phonemeToPlay = phonemeAliasMap[component.phoneme] || component.phoneme;
            await playLocalAudio(`/${phonemeToPlay}/`);
        } else {
            await new Promise(resolve => setTimeout(resolve, 200));
        }
        if (block) block.classList.remove('highlight');
    }
    await new Promise(resolve => setTimeout(resolve, 200));
    const wordDisplayContainer = document.querySelector('.word-display');
    if (wordDisplayContainer) {
        wordDisplayContainer.classList.add('final-reveal');
    }
    await new Promise(resolve => setTimeout(resolve, 400));
    if (playFullWord) {
        await new Promise(resolve => playAudio(word, resolve));
    }
    isPlaying = false;
}

// --- MODIFICATION START ---
// Added comprehensive logging to this function.
function checkAnswer() {
    console.log('[LOG] checkAnswer function started.');

    if (currentIndex < 0 || !wordList[currentIndex]) {
        console.error('[LOG] Error: Invalid currentIndex or wordList is empty.');
        return;
    }

    const correctWord = wordList[currentIndex].word;
    console.log(`[LOG] Correct word is: "${correctWord}"`);
    
    let userAnswer = '';
    document.querySelectorAll('.display-box').forEach((box, index) => {
        const content = box.querySelector('.display-word');
        if (content && content.textContent.trim()) {
            const letter = content.textContent.trim();
            userAnswer += letter;
            console.log(`[LOG] Box #${index + 1} contains: "${letter}". Current user answer: "${userAnswer}"`);
        } else {
             console.log(`[LOG] Box #${index + 1} is empty.`);
        }
    });

    console.log(`[LOG] Final assembled user answer: "${userAnswer}"`);
    console.log(`[LOG] Comparing (lowercase): "${userAnswer.toLowerCase()}" with "${correctWord.toLowerCase()}"`);

    if (userAnswer.toLowerCase() === correctWord.toLowerCase()) {
        console.log('[LOG] Result: Correct!');
        alert(`正确! 答案是: ${correctWord}`);
        document.getElementById('next-word-btn').disabled = false;
        document.getElementById('check-answer-btn').disabled = true;
        document.getElementById('show-answer-btn').disabled = true;
    } else {
        console.log('[LOG] Result: Incorrect.');
        alert(`不对哦，再试一次！`);
        const displayContainer = document.querySelector('.display-boxes-container');
        displayContainer.classList.add('shake-animation');
        setTimeout(() => displayContainer.classList.remove('shake-animation'), 500);
    }
    console.log('[LOG] checkAnswer function finished.');
}
// --- MODIFICATION END ---

function createLetterKeyboard() {
    const keyboardContainer = document.getElementById('letter-keyboard');
    if (!keyboardContainer) return;
    keyboardContainer.innerHTML = '';
    const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
    alphabet.forEach(letter => {
        const key = document.createElement('div');
        key.className = 'letter-key';
        key.textContent = letter;
        key.addEventListener('click', () => handleLetterKeyClick(letter));
        keyboardContainer.appendChild(key);
    });
}

function handleLetterKeyClick(letter) {
    const displayBoxes = Array.from(document.querySelectorAll('.display-box'));
    const emptyBox = displayBoxes.find(box => !box.textContent.trim());
    if (emptyBox) {
        let displayContent = document.createElement("div");
        displayContent.className = "display-word";
        displayContent.textContent = letter;
        emptyBox.innerHTML = "";
        emptyBox.appendChild(displayContent);
    }
}

function handleDeleteLetter() {
    const displayBoxes = Array.from(document.querySelectorAll('.display-box'));
    const lastFilledBox = displayBoxes.reverse().find(box => box.textContent.trim());
    if (lastFilledBox) {
        lastFilledBox.innerHTML = '';
    }
}

function handleClearAll() {
    document.querySelectorAll('.display-box').forEach(box => {
        box.innerHTML = '';
        box.classList.remove('show-answer');
    });
}

function updateUIVisibility(state) {
    const { uploadSection, modeSelection, reviewDisplay, testDisplay, phonicsList, sandboxControls, actionControls, testControls } = ui;
    const allToggleable = [uploadSection, modeSelection, reviewDisplay, testDisplay, phonicsList, sandboxControls, actionControls, testControls];
    allToggleable.forEach(el => { if (el) el.style.display = 'none'; });
    const nextBtn = document.getElementById('next-word-btn');
    const checkBtn = document.getElementById('check-answer-btn');
    const replayReviewBtn = document.getElementById('replay-review-btn');
    const replayTestBtn = document.getElementById('replay-test-btn');
    const showAnswerBtn = document.getElementById('show-answer-btn');
    switch (state) {
        case 'initial':
            uploadSection.style.display = 'block';
            testDisplay.style.display = 'flex';
            phonicsList.style.display = 'block';
            sandboxControls.style.display = 'flex';
            break;
        case 'modeSelection':
            modeSelection.style.display = 'flex';
            break;
        case 'review':
            modeSelection.style.display = 'flex';
            reviewDisplay.style.display = 'flex';
            actionControls.style.display = 'flex';
            replayReviewBtn.style.display = 'inline-block';
            nextBtn.style.display = 'inline-block';
            checkBtn.style.display = 'none';
            showAnswerBtn.style.display = 'none';
            replayTestBtn.style.display = 'none';
            break;
        case 'test':
            modeSelection.style.display = 'flex';
            testDisplay.style.display = 'flex';
            testControls.style.display = 'flex';
            actionControls.style.display = 'flex';
            replayReviewBtn.style.display = 'none';
            nextBtn.style.display = 'inline-block';
            checkBtn.style.display = 'inline-block';
            showAnswerBtn.style.display = 'inline-block';
            replayTestBtn.style.display = 'inline-block';
            break;
    }
}

function resetToInitialState() {
    currentMode = null;
    wordList = [];
    currentIndex = -1;
    document.getElementById('wordlist-upload').value = '';
    updateUIVisibility('initial');
}

function showAnswer() {
    if (currentIndex < 0) return;
    const correctWord = wordList[currentIndex].word;
    const letters = correctWord.split('');
    const displayBoxes = document.querySelectorAll('.display-box');
    displayBoxes.forEach((box, index) => {
        box.innerHTML = '';
        if (letters[index]) {
            let displayContent = document.createElement("div");
            displayContent.className = "display-word";
            displayContent.textContent = letters[index];
            box.appendChild(displayContent);
            box.classList.add('show-answer');
        }
    });
    document.getElementById('check-answer-btn').disabled = true;
    document.getElementById('show-answer-btn').disabled = true;
    document.getElementById('next-word-btn').disabled = false;
}