const algorithmSelect = document.getElementById('algorithm-select');
const startBtn        = document.getElementById('start-btn');
const resetBtn        = document.getElementById('reset-btn');
const arrayContainer  = document.getElementById('array-container');
const currentAlgorithmSpan = document.getElementById('current-algorithm');
const statusSpan      = document.getElementById('status');
const comparisonsSpan = document.getElementById('comparisons');
const swapsSpan       = document.getElementById('swaps');
const stepDescription = document.getElementById('step-description');

const arrayLengthInput = document.getElementById('array-length');
const arrayInput       = document.getElementById('array-input');
const randomBtn        = document.getElementById('random-btn');

let array       = [];
let comparisons = 0;
let swaps       = 0;
let isSorting   = false;

const ANIMATION_SPEED = 700;

window.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
});

function setupEventListeners() {
    startBtn.addEventListener('click', startSorting);
    resetBtn.addEventListener('click', resetArray);
    algorithmSelect.addEventListener('change', updateAlgorithmDisplay);

    
    arrayInput.addEventListener('input', tryBuildArray);
    arrayLengthInput.addEventListener('input', tryBuildArray);
    randomBtn.addEventListener('click', generateRandomArray);
}


function tryBuildArray() {
    if (isSorting) return;

    const inputValues = arrayInput.value.trim();
    if (!inputValues) {
       
        array = [];
        showEmptyState();
        resetStats();
        return;
    }

    const values = inputValues.split(',').map(v => parseInt(v.trim())).filter(v => !isNaN(v));

    const lengthRaw = arrayLengthInput.value.trim();
    const length    = parseInt(lengthRaw);

    
    if (lengthRaw !== '' && !isNaN(length) && length > 0) {
        if (values.length !== length) return; 
    }

    if (values.length === 0) return;

    array = values;
    resetStats();
    renderArray();
    updateStatus('Ready');
    updateStepDescription('Array loaded. Select an algorithm and press Start.');
}



function generateRandomArray() {
    if (isSorting) return;

    
    const lengthRaw = arrayLengthInput.value.trim();
    const length    = parseInt(lengthRaw);
    const count     = (!isNaN(length) && length > 0) ? Math.min(length, 20) : Math.floor(Math.random() * 6) + 5;

    
    const values = Array.from({ length: count }, () => Math.floor(Math.random() * 99) + 1);

    arrayInput.value = values.join(', ');
    if (!lengthRaw) arrayLengthInput.value = count;

    array = values;
    resetStats();
    renderArray();
    updateStatus('Ready');
    updateStepDescription(`Random array of ${count} elements generated. Select an algorithm and press Start.`);
}



function renderArray() {
    arrayContainer.innerHTML = '';

    const maxVal = Math.max(...array, 1);
    const containerH = arrayContainer.clientHeight || 300;
    const maxBarH    = containerH - 30;

    array.forEach((value, index) => {
        const bar        = document.createElement('div');
        bar.className    = 'array-bar';
        const barHeight  = Math.max(24, Math.round((value / maxVal) * maxBarH));
        bar.style.height = `${barHeight}px`;
        bar.textContent  = value;
        bar.setAttribute('data-index', index);
        arrayContainer.appendChild(bar);
    });
}

function showEmptyState() {
    arrayContainer.innerHTML = `
        <div class="empty-state">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <path d="M3 9h18M9 21V9"/>
            </svg>
            <p>Enter array values to begin</p>
        </div>`;
}


function updateAlgorithmDisplay() {
    const map = {
        '':          '—',
        'bubble':    'Bubble Sort',
        'selection': 'Selection Sort',
        'insertion': 'Insertion Sort'
    };
    currentAlgorithmSpan.textContent = map[algorithmSelect.value] ?? '—';
}

async function startSorting() {
    if (algorithmSelect.value === '') {
        flashInput(algorithmSelect, 'Please select an algorithm first.');
        return;
    }

    if (array.length === 0) {
        flashInput(arrayInput, 'Please enter array elements first.');
        return;
    }

    if (isSorting) return;

    isSorting = true;
    startBtn.disabled        = true;
    resetBtn.disabled        = true;
    randomBtn.disabled       = true;
    algorithmSelect.disabled = true;
    arrayInput.disabled      = true;
    arrayLengthInput.disabled = true;

    updateStatus('Sorting…');
    comparisons = 0;
    swaps       = 0;
    updateStatistics();

    const algo = algorithmSelect.value;
    if      (algo === 'bubble')    await bubbleSort();
    else if (algo === 'selection') await selectionSort();
    else if (algo === 'insertion') await insertionSort();

    markAllAsSorted();
    updateStatus('Complete ✓');
    updateStepDescription('Array is now sorted! Press Reset to start over.');

    isSorting = false;
    startBtn.disabled         = false;
    resetBtn.disabled         = false;
    randomBtn.disabled        = false;
    algorithmSelect.disabled  = false;
    arrayInput.disabled       = false;
    arrayLengthInput.disabled = false;
}

function resetArray() {
    if (isSorting) return;
    
    array = [];

    arrayInput.value       = '';
    arrayLengthInput.value = '';

    showEmptyState();

    resetStats();
    updateStatus('Ready');
    updateStepDescription('Enter your array values, choose an algorithm, then hit Start.');
}

async function bubbleSort() {
    const n = array.length;

    for (let i = 0; i < n - 1; i++) {
        let swapped = false;

        for (let j = 0; j < n - i - 1; j++) {
            highlightBars([j, j + 1], 'comparing');
            updateStepDescription(`Comparing index ${j} (${array[j]}) and index ${j + 1} (${array[j + 1]})`);
            comparisons++;
            updateStatistics();
            await sleep(ANIMATION_SPEED);

            if (array[j] > array[j + 1]) {
                highlightBars([j, j + 1], 'swapping');
                updateStepDescription(`Swapping ${array[j]} and ${array[j + 1]}`);

                [array[j], array[j + 1]] = [array[j + 1], array[j]];
                swaps++;
                updateStatistics();

                renderArray();
                highlightBars([j, j + 1], 'swapping');
                await sleep(ANIMATION_SPEED);

                swapped = true;
            }

            removeHighlight();
        }

        markAsSorted(n - i - 1);
        if (!swapped) break;
    }

    markAsSorted(0);
}

async function selectionSort() {
    const n = array.length;

    for (let i = 0; i < n - 1; i++) {
        let minIndex = i;
        updateStepDescription(`Pass ${i + 1}: Finding minimum from index ${i}`);

        for (let j = i + 1; j < n; j++) {
            highlightBars([minIndex, j], 'comparing');
            updateStepDescription(`Comparing current min (${array[minIndex]}) with element at index ${j} (${array[j]})`);
            comparisons++;
            updateStatistics();
            await sleep(ANIMATION_SPEED);

            if (array[j] < array[minIndex]) {
                minIndex = j;
            }

            removeHighlight();
        }

        if (minIndex !== i) {
            highlightBars([i, minIndex], 'swapping');
            updateStepDescription(`Placing minimum (${array[minIndex]}) at index ${i}`);

            [array[i], array[minIndex]] = [array[minIndex], array[i]];
            swaps++;
            updateStatistics();

            renderArray();
            highlightBars([i, minIndex], 'swapping');
            await sleep(ANIMATION_SPEED);
        }

        markAsSorted(i);
        removeHighlight();
    }

    markAsSorted(n - 1);
}

async function insertionSort() {
    const n = array.length;
    markAsSorted(0);

    for (let i = 1; i < n; i++) {
        const key = array[i];
        let j     = i - 1;

        updateStepDescription(`Inserting element ${key} into sorted portion`);

        while (j >= 0 && array[j] > key) {
            highlightBars([j, j + 1], 'swapping');
            updateStepDescription(`Shifting ${array[j]} one position right to make room for ${key}`);
            comparisons++;
            updateStatistics();

            array[j + 1] = array[j];
            renderArray();
            highlightBars([j, j + 1], 'swapping');
            await sleep(ANIMATION_SPEED);

            j--;
            swaps++;
            updateStatistics();
        }

        array[j + 1] = key;
        renderArray();
        await sleep(ANIMATION_SPEED);

        markAsSorted(i);
        removeHighlight();
    }
}


function highlightBars(indices, className) {
    const bars = document.querySelectorAll('.array-bar');
    removeHighlight();
    indices.forEach(i => {
        if (bars[i]) bars[i].classList.add(className);
    });
}

function removeHighlight() {
    document.querySelectorAll('.array-bar').forEach(bar => {
        bar.classList.remove('comparing', 'swapping');
    });
}

function markAsSorted(index) {
    const bars = document.querySelectorAll('.array-bar');
    if (bars[index]) bars[index].classList.add('sorted');
}

function markAllAsSorted() {
    document.querySelectorAll('.array-bar').forEach(bar => bar.classList.add('sorted'));
}

function updateStatus(status) {
    statusSpan.textContent = status;
}

function updateStepDescription(desc) {
    stepDescription.textContent = desc;
}

function updateStatistics() {
    comparisonsSpan.textContent = comparisons;
    swapsSpan.textContent       = swaps;
}

function resetStats() {
    comparisons = 0;
    swaps       = 0;
    updateStatistics();
}

function flashInput(el, message) {
    el.style.borderColor = '#ef4444';
    el.style.boxShadow   = '0 0 0 3px rgba(239,68,68,0.2)';
    updateStepDescription('⚠️ ' + message);
    setTimeout(() => {
        el.style.borderColor = '';
        el.style.boxShadow   = '';
    }, 1500);
}


function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
