// sandbox.js (Final Corrected Version)

const singleSounds=[{text:"A",phonetic:"/æ/, /eɪ/"},{text:"B",phonetic:"/b/"},{text:"C",phonetic:"/k/, /s/"},{text:"D",phonetic:"/d/"},{text:"E",phonetic:"/ɛ/, /i/"},{text:"F",phonetic:"/f/"},{text:"G",phonetic:"/ɡ/, /dʒ/"},{text:"H",phonetic:"/h/"},{text:"I",phonetic:"/ɪ/, /aɪ/"},{text:"J",phonetic:"/dʒ/"},{text:"K",phonetic:"/k/"},{text:"L",phonetic:"/l/"},{text:"M",phonetic:"/m/"},{text:"N",phonetic:"/n/"},{text:"O",phonetic:"/ɑ/, /oʊ/"},{text:"P",phonetic:"/p/"},{text:"Q",phonetic:"/kw/"},{text:"R",phonetic:"/r/"},{text:"S",phonetic:"/s/, /z/"},{text:"T",phonetic:"/t/"},{text:"U",phonetic:"/ʌ/, /juː/"},{text:"V",phonetic:"/v/"},{text:"W",phonetic:"/w/"},{text:"X",phonetic:"/ks/, /ɡz/"},{text:"Y",phonetic:"/j/, /aɪ/, /ɪ/"},{text:"Z",phonetic:"/z/"}];
const consonantDigraphs=[{text:"CH",phonetic:"/tʃ/"},{text:"CK",phonetic:"/k/"},{text:"DG",phonetic:"/dʒ/"},{text:"NG",phonetic:"/ŋ/"},{text:"PH",phonetic:"/f/"},{text:"SH",phonetic:"/ʃ/"},{text:"TH",phonetic:"/θ/, /ð/"},{text:"WH",phonetic:"/w/, /h/"}];
const vowelDigraphs=[{text:"AI",phonetic:"/eɪ/"},{text:"AU",phonetic:"/ɔ/"},{text:"AW",phonetic:"/ɔ/"},{text:"AY",phonetic:"/eɪ/"},{text:"EA",phonetic:"/i/, /ɛ/, /ɪ/"},{text:"EE",phonetic:"/i/"},{text:"EY",phonetic:"/i/, /eɪ/"},{text:"IE",phonetic:"/aɪ/, /i/"},{text:"OA",phonetic:"/oʊ/"},{text:"OE",phonetic:"/oʊ/"},{text:"OO",phonetic:"/u/, /ʊ/"},{text:"OU",phonetic:"/aʊ/"},{text:"OW",phonetic:"/oʊ/, /aʊ/"},{text:"UE",phonetic:"/u/, /juː/"},{text:"UI",phetic:"/u/"}];
const trigraphs=[{text:"DGE",phonetic:"/dʒ/"},{text:"EAU",phonetic:"/juː/, /oʊ/"},{text:"IGH",phonetic:"/aɪ/"},{text:"TCH",phonetic:"/tʃ/"}];
const rControlledVowels=[{text:"AR",phonetic:"/ɑr/"},{text:"ER",phonetic:"/ɜr/"},{text:"IR",phonetic:"/ɜr/"},{text:"OR",phonetic:"/ɔr/"},{text:"UR",phonetic:"/ɜr/"}];
const diphthongs=[{text:"OI",phonetic:"/ɔɪ/"},{text:"OY",phonetic:"/ɔɪ/"},{text:"OU",phonetic:"/aʊ/"},{text:"OW",phonetic:"/aʊ/"}];

let isOnline = navigator.onLine;
let isAmericanPronunciation = true;
let operationHistory = [];
const ui = {};
let activeTouches = new Map();

document.addEventListener('DOMContentLoaded', () => {
    ui.uploadSection = document.querySelector('.upload-section');
    ui.modeSelection = document.querySelector('.mode-selection');
    ui.reviewDisplay = document.getElementById('review-display');
    ui.testDisplay = document.querySelector('.display-boxes-container');
    ui.phonicsList = document.querySelector('.word-groups');
    ui.sandboxControls = document.querySelector('.controls');
    ui.actionControls = document.querySelector('.action-controls');
    ui.testControls = document.querySelector('.test-controls');
    ui.mainControlsContainer = document.querySelector('.main-controls');
    initializeWords();
    if (typeof initTutorEventListeners === 'function') initTutorEventListeners();
    if (typeof updateUIVisibility === 'function') updateUIVisibility('initial');
});

function initializeWords() {
    const groups = [{id:"single-sounds",title:"Single Sounds",words:singleSounds},{id:"consonant-digraphs",title:"Consonant Digraphs",words:consonantDigraphs},{id:"vowel-digraphs",title:"Vowel Digraphs/Vowel Teams",words:vowelDigraphs},{text:"Trigraphs",words:trigraphs},{id:"r-controlled-vowels",title:"R-Controlled Vowels",words:rControlledVowels},{id:"diphthongs",title:"Diphthongs",words:diphthongs}];
    const wordGroupsContainer = document.querySelector(".word-groups");
    wordGroupsContainer.innerHTML = "";
    groups.forEach(group => {
        const groupElement = document.createElement("div");
        groupElement.className = "group";
        const titleElement = document.createElement("h2");
        titleElement.textContent = group.title;
        groupElement.appendChild(titleElement);
        const wordsContainer = document.createElement("div");
        wordsContainer.className = "words";
        group.words.forEach(word => {
            if (word.text.includes("_")) return;
            const wordElement = document.createElement("div");
            wordElement.className = "word";
            wordElement.setAttribute("draggable", "true");
            wordElement.innerHTML = `<span class="word-text">${word.text.toLowerCase()}</span> ${word.phonetic?`<span class="word-phonetic">${word.phonetic}</span>`:""}`;
            wordElement.addEventListener('click', async () => await playLocalAudio(word.phonetic));
            wordElement.addEventListener("dragstart", dragWord);
            wordElement.addEventListener("touchstart", touchStart, { passive: false });
            wordElement.addEventListener("touchmove", touchMove, { passive: false });
            wordElement.addEventListener("touchend", touchEnd);
            wordsContainer.appendChild(wordElement);
        });
        groupElement.appendChild(wordsContainer);
        wordGroupsContainer.appendChild(groupElement);
    });
}
function allowDrop(ev){ev.preventDefault()}
function dragWord(e){e.dataTransfer.setData("text", e.target.outerHTML)}
function drop(ev){ev.preventDefault();const data = e.dataTransfer.getData("text");const newElement = document.createElement('div');newElement.innerHTML = data;const wordElement = newElement.firstChild;const dropTarget = ev.target.closest(".display-box");if(dropTarget) handleDrop(dropTarget, wordElement);}
function touchStart(e){const touch=e.touches[0];const originalElement=e.target.closest('.word');if(!originalElement)return;e.preventDefault();const clone=originalElement.cloneNode(true);clone.style.position='fixed';clone.style.zIndex='1000';clone.style.opacity='0.8';clone.style.pointerEvents='none';document.body.appendChild(clone);const rect=originalElement.getBoundingClientRect();const offsetX=touch.clientX-rect.left;const offsetY=touch.clientY-rect.top;activeTouches.set(touch.identifier,{clone:clone,original:originalElement,offsetX:offsetX,offsetY:offsetY});positionClone(clone,touch.clientX,touch.clientY,offsetX,offsetY)}
function touchMove(e){if(activeTouches.size>0){e.preventDefault()}for(const touch of e.changedTouches){const activeTouch=activeTouches.get(touch.identifier);if(activeTouch){positionClone(activeTouch.clone,touch.clientX,touch.clientY,activeTouch.offsetX,activeTouch.offsetY)}}}
function touchEnd(e){for(const touch of e.changedTouches){const activeTouch=activeTouches.get(touch.identifier);if(activeTouch){activeTouch.clone.style.display='none';const dropTarget=document.elementFromPoint(touch.clientX,touch.clientY)?.closest('.display-box');if(dropTarget){handleDrop(dropTarget,activeTouch.original)}document.body.removeChild(activeTouch.clone);activeTouches.delete(touch.identifier)}}}
function positionClone(element,x,y,offsetX,offsetY){element.style.left=`${x-offsetX}px`;element.style.top=`${y-offsetY}px`}
function handleDrop(target,word){if(!target||!target.classList.contains("display-box"))return;const wordContent=word.querySelector(".word-text").textContent.toLowerCase().trim();operationHistory.push({targetId:target.id,previousContent:target.innerHTML});let displayContent=document.createElement("div");displayContent.className="display-word";displayContent.textContent=wordContent;target.innerHTML="";target.appendChild(displayContent)}
function clearAll(){document.querySelectorAll(".display-box").forEach(box=>{if(box.innerHTML!==""){operationHistory.push({targetId:box.id,previousContent:box.innerHTML});box.innerHTML=""}})}
function undo(){if(operationHistory.length>0){const lastOperation=operationHistory.pop();const targetElement=document.getElementById(lastOperation.targetId);if(targetElement){targetElement.innerHTML=lastOperation.previousContent}}}

function playAudio(textToSpeak, onEndCallback) {
    if (!isOnline) {
        if ('speechSynthesis' in window) {
            console.log(`[LOG] Playing offline TTS for: "${textToSpeak}"`);
            const utterance = new SpeechSynthesisUtterance(textToSpeak);
            utterance.lang = isAmericanPronunciation ? 'en-US' : 'en-GB';
            if (onEndCallback) utterance.onend = onEndCallback;
            window.speechSynthesis.speak(utterance);
        } else {
            console.warn("Offline, and Speech Synthesis not supported.");
            if(onEndCallback) onEndCallback();
        }
        return;
    }
    const type = isAmericanPronunciation ? 0 : 1;
    const audioUrl = `https://dict.youdao.com/dictvoice?type=${type}&audio=${encodeURIComponent(textToSpeak)}`;
    console.log(`[LOG] Playing online audio from URL: ${audioUrl}`);
    const audio = new Audio(audioUrl);
    audio.play().catch(error => {
        console.error(`Error playing online audio for "${textToSpeak}":`, error);
        if(onEndCallback) onEndCallback();
    });
    if (onEndCallback) audio.onended = onEndCallback;
}

// --- MODIFIED SECTION START ---

// Cleaner and more accurate phoneme-to-filename mapping.
const phonemeToFilenameMap = {
    '/æ/':'æ', '/eɪ/':'eɪ', '/b/':'b', '/k/':'k', '/s/':'s', '/d/':'d', '/ɛ/':'ɛ',
    '/i/':'i', '/iː/':'i', '/f/':'f', '/ɡ/':'ɡ', '/dʒ/':'dʒ', '/h/':'h', '/ɪ/':'ɪ',
    '/aɪ/':'aɪ', '/l/':'l', '/m/':'m', '/n/':'n', '/ɑ/':'ɑ', '/ɒ/':'ɒ', '/oʊ/':'oʊ',
    '/p/':'p', '/kw/':'kw', '/r/':'r', '/z/':'z', '/t/':'t', '/ʌ/':'ʌ', '/juː/':'juː',
    '/v/':'v', '/w/':'w', '/ks/':'ks', '/ɡz/':'gz', '/j/':'j', '/tʃ/':'tʃ',
    '/ŋ/':'ŋ', '/ʃ/':'ʃ', '/θ/':'θ', '/ð/':'ð', '/ɔ/':'ɔ', '/ʊ/':'ʊ', '/u/':'u',
    '/uː/':'u', '/aʊ/':'aʊ', '/ɔɪ/':'ɔɪ', '/ɜr/':'ɜr', '/ɑr/':'ɑr', '/ɔr/':'ɔr',
    '/ər/':'ər', // Maps specifically to an 'er' sound file if you have one, or could be 'ɜr'
    '/ə/':'ə', '/ʒ/':'ʒ', '/ɑː/':'ɑː','/ɚ/':'ɚ','/ɔː/':'ɔ'
};

const knownPhonemes = [...new Set(Object.keys(phonemeToFilenameMap).flatMap(key => key.replace(/[\/ˈ]/g, '').split(',').map(k => k.trim())))]
    .sort((a, b) => b.length - a.length);

async function playLocalAudio(phonetic) {
    if (!phonetic) {
        console.warn("[LOG] playLocalAudio called with no phonetic string.");
        return false;
    }
    
    let cleanPhonetic = phonetic.split(',')[0].trim().replace(/[\/ˈ]/g, '');
    let remaining = cleanPhonetic;
    const phonemesToPlay = [];

    while (remaining.length > 0) {
        const match = knownPhonemes.find(p => remaining.startsWith(p));
        if (match) {
            phonemesToPlay.push(match);
            remaining = remaining.substring(match.length);
        } else {
            // --- MODIFICATION START: FALLBACK LOGIC ---
            // If parsing fails from the very beginning, try direct playback.
            if (remaining === cleanPhonetic) {
                console.warn(`[WARN] Could not parse "${cleanPhonetic}" using known phonemes. Attempting direct audio file lookup as a fallback.`);
                try {
                    const audioPath = `ipa/${encodeURIComponent(cleanPhonetic)}.mp3`;
                    const audio = new Audio(audioPath);
                    
                    await new Promise((resolve, reject) => {
                        audio.onended = resolve;
                        audio.onerror = (err) => {
                            console.error(`ERROR: Fallback playback for ${audioPath} also failed.`, err);
                            reject(new Error(`Failed to play ${cleanPhonetic}`));
                        };
                        audio.play().catch(reject);
                    });
                    
                    console.log(`[LOG] Fallback playback successful for: ${audioPath}`);
                    return true; // Fallback succeeded, exit function.
                } catch (error) {
                    // This catch block will run if the promise is rejected.
                    console.error(`FATAL: Standard parsing failed AND fallback playback failed for "${cleanPhonetic}".`);
                    return false; // Both methods failed.
                }
            }
            // If it fails after partially parsing, it's a true error.
            console.error(`FATAL: Cannot parse phoneme segment "${remaining}" in "${cleanPhonetic}".`);
            return false;
            // --- MODIFICATION END ---
        }
    }

    if (phonemesToPlay.length === 0) {
        console.warn(`[LOG] No valid phonemes found to play for input: "${phonetic}"`);
        return false;
    }

    console.log(`[LOG] Input: "${phonetic}". Parsed to play phonemes: [${phonemesToPlay.join(', ')}]`);

    try {
        for (const p of phonemesToPlay) {
            const filenameKey = Object.keys(phonemeToFilenameMap).find(key => {
                const cleanKeyParts = key.replace(/[\/]/g, '').split(',').map(k => k.trim());
                return cleanKeyParts.includes(p);
            });

            if (!filenameKey) {
                console.error(`FATAL: No local audio mapping for parsed phoneme "${p}".`);
                continue;
            }

            const filename = phonemeToFilenameMap[filenameKey];
            const encodedFilename = encodeURIComponent(filename);
            const audioPath = `ipa/${encodedFilename}.mp3`;
            console.log(`[LOG] Playing local audio file for '${p}': ${audioPath}`);
            const audio = new Audio(audioPath);
            
            await new Promise((resolve, reject) => {
                audio.onended = resolve;
                audio.onerror = (err) => {
                    console.error(`ERROR: Could not play local audio file ${audioPath}.`, err);
                    reject(new Error(`Failed to play ${filename}`));
                };
                audio.play().catch(reject);
            });
        }
    } catch (error) {
        console.error("Audio playback sequence failed:", error);
        return false;
    }

    return true;
}// --- MODIFIED SECTION END ---