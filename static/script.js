let currentAnimation = null;
let animationSteps = [];
let currentStepIndex = 0;
let currentSolutionData = null;

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    updateDimensions();
    checkBalance();
});

// Обновление размеров матрицы
function updateDimensions() {
    const suppliersCount = parseInt(document.getElementById('suppliersCount').value);
    const consumersCount = parseInt(document.getElementById('consumersCount').value);

    updateSupplyInputs(suppliersCount);
    updateDemandInputs(consumersCount);
    generateCostsMatrix(suppliersCount, consumersCount);
    checkBalance();
}

function updateSupplyInputs(count) {
    const supplyInputs = document.getElementById('supplyInputs');
    supplyInputs.innerHTML = '';

    for (let i = 0; i < count; i++) {
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'supply-input';
        input.value = Math.floor(Math.random() * 50) + 10;
        input.min = '0';
        input.oninput = checkBalance;
        supplyInputs.appendChild(input);
    }
}

function updateDemandInputs(count) {
    const demandInputs = document.getElementById('demandInputs');
    demandInputs.innerHTML = '';

    for (let i = 0; i < count; i++) {
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'demand-input';
        input.value = Math.floor(Math.random() * 50) + 10;
        input.min = '0';
        input.oninput = checkBalance;
        demandInputs.appendChild(input);
    }
}

// Генерация матрицы стоимостей
function generateCostsMatrix(rows, cols) {
    const costsMatrix = document.getElementById('costsMatrix');
    costsMatrix.innerHTML = '';

    for (let i = 0; i < rows; i++) {
        const row = document.createElement('div');
        row.className = 'cost-row';

        for (let j = 0; j < cols; j++) {
            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'cost-input';
            input.value = Math.floor(Math.random() * 10) + 1;
            input.min = '0';
            row.appendChild(input);
        }

        costsMatrix.appendChild(row);
    }
}

// Генерация случайных данных
function generateRandom() {
    const suppliersCount = parseInt(document.getElementById('suppliersCount').value);
    const consumersCount = parseInt(document.getElementById('consumersCount').value);

    updateSupplyInputs(suppliersCount);
    updateDemandInputs(consumersCount);
    generateCostsMatrix(suppliersCount, consumersCount);
    checkBalance();
}

// Проверка баланса
function checkBalance() {
    const supplyInputs = document.querySelectorAll('.supply-input');
    const demandInputs = document.querySelectorAll('.demand-input');

    let totalSupply = 0;
    let totalDemand = 0;

    supplyInputs.forEach(input => {
        totalSupply += parseInt(input.value) || 0;
    });

    demandInputs.forEach(input => {
        totalDemand += parseInt(input.value) || 0;
    });

    const balanceStatus = document.getElementById('balanceStatus');

    if (totalSupply === totalDemand) {
        balanceStatus.innerHTML = `
            ✅ Система сбалансирована<br>
            Сумма запасов: ${totalSupply} = Сумма потребностей: ${totalDemand}
        `;
        balanceStatus.className = 'balance-status balance-balanced';
    } else {
        const difference = Math.abs(totalSupply - totalDemand);
        balanceStatus.innerHTML = `
            ⚠️ Система не сбалансирована<br>
            Сумма запасов: ${totalSupply} ≠ Сумма потребностей: ${totalDemand}<br>
            Разница: ${difference}
        `;
        balanceStatus.className = 'balance-status balance-unbalanced';
    }
}

// Показать уведомление
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Решение задачи
function solveProblem() {
    const supply = Array.from(document.querySelectorAll('.supply-input')).map(input => parseInt(input.value) || 0);
    const demand = Array.from(document.querySelectorAll('.demand-input')).map(input => parseInt(input.value) || 0);
    const costs = Array.from(document.querySelectorAll('.cost-row')).map(row =>
        Array.from(row.querySelectorAll('.cost-input')).map(input => parseInt(input.value) || 0)
    );

    // Проверка на пустые значения
    if (supply.some(s => isNaN(s)) || demand.some(d => isNaN(d)) || costs.some(row => row.some(c => isNaN(c)))) {
        showNotification('Пожалуйста, заполните все поля корректными числами', 'error');
        return;
    }

    // Показываем состояние загрузки
    const solveButton = document.querySelector('.btn-primary');
    const originalText = solveButton.textContent;
    solveButton.textContent = 'Решение...';
    solveButton.classList.add('loading');

    fetch('/solve', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                supply: supply,
                demand: demand,
                costs: costs
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                displayResults(data);
                showNotification('Задача успешно решена!');
            } else {
                showNotification('Ошибка: ' + data.error, 'error');
                console.error('Server error:', data.error);
            }
        })
        .catch(error => {
            showNotification('Ошибка сети: ' + error, 'error');
            console.error('Network error:', error);
        })
        .finally(() => {
            // Восстанавливаем кнопку
            solveButton.textContent = originalText;
            solveButton.classList.remove('loading');
        });
}

// Отображение результатов
function displayResults(data) {
    document.getElementById('results').style.display = 'block';
    currentSolutionData = data;

    // Прокрутка к результатам
    document.getElementById('results').scrollIntoView({ behavior: 'smooth' });

    // Отображение исходной задачи
    const originalProblem = document.getElementById('originalProblem');
    originalProblem.innerHTML = `
        <h4>Исходная задача:</h4>
        <p><strong>Поставщики:</strong> [${data.original_data.supply.join(', ')}]</p>
        <p><strong>Потребители:</strong> [${data.original_data.demand.join(', ')}]</p>
        <p><strong>Сумма запасов:</strong> ${data.original_data.supply.reduce((a, b) => a + b)}</p>
        <p><strong>Сумма потребностей:</strong> ${data.original_data.demand.reduce((a, b) => a + b)}</p>
    `;

    // Информация о балансе
    const balanceInfo = document.getElementById('balanceInfo');
    if (data.was_balanced) {
        balanceInfo.innerHTML = `
            <h4>✅ Система сбалансирована</h4>
            <p>Балансировка не потребовалась</p>
        `;
    } else {
        const totalSupply = data.original_data.supply.reduce((a, b) => a + b);
        const totalDemand = data.original_data.demand.reduce((a, b) => a + b);
        balanceInfo.innerHTML = `
            <h4>⚠️ Система не сбалансирована</h4>
            <p><strong>Сумма запасов:</strong> ${totalSupply} ≠ <strong>Сумма потребностей:</strong> ${totalDemand}</p>
            <p><strong>Разница:</strong> ${Math.abs(totalSupply - totalDemand)}</p>
        `;
    }

    // Информация о фиктивном поставщике/потребителе
    const fictitiousInfo = document.getElementById('fictitiousInfo');
    if (data.fictitious_added) {
        if (data.fictitious_added.type === 'consumer') {
            fictitiousInfo.innerHTML = `
                <h4>📋 Введен фиктивный потребитель</h4>
                <p>Добавлен фиктивный потребитель B${data.m} с потребностью ${data.fictitious_added.amount}</p>
                <p><em>Стоимость перевозок к фиктивному потребителю равна 0</em></p>
            `;
        } else {
            fictitiousInfo.innerHTML = `
                <h4>📋 Введен фиктивный поставщик</h4>
                <p>Добавлен фиктивный поставщик A${data.n} с запасом ${data.fictitious_added.amount}</p>
                <p><em>Стоимость перевозок от фиктивного поставщика равна 0</em></p>
            `;
        }
    } else {
        fictitiousInfo.innerHTML = '';
    }

    // Отображение решения
    displaySolutionTable(data);

    // Общая стоимость
    document.getElementById('totalCost').textContent = data.total_cost;

    // Сохранение шагов анимации
    animationSteps = data.animation_steps;
    currentStepIndex = 0;
    document.getElementById('totalSteps').textContent = animationSteps.length;
    document.getElementById('currentStep').textContent = '0';

    // Показ первого шага
    showAnimationStep(0);
}

// Отображение таблицы решения
function displaySolutionTable(data) {
    const solutionTable = document.getElementById('solutionTable');
    solutionTable.innerHTML = '';

    const n = data.n;
    const m = data.m;
    const solution = data.solution;
    const costs = data.balanced_costs;

    // Создаем таблицу в стиле примера
    const table = document.createElement('div');
    table.className = 'solution-table';

    // Заголовки столбцов
    const headerRow = document.createElement('div');
    headerRow.className = 'solution-row';

    const emptyCell = document.createElement('div');
    emptyCell.className = 'solution-cell header';
    emptyCell.textContent = '';
    headerRow.appendChild(emptyCell);

    for (let j = 0; j < m; j++) {
        const headerCell = document.createElement('div');
        headerCell.className = 'solution-cell header';
        headerCell.textContent = `B${j+1}`;

        // Помечаем фиктивного потребителя
        if (data.fictitious_added && data.fictitious_added.type === 'consumer' && j === m - 1) {
            headerCell.textContent += ' (фикт.)';
            headerCell.classList.add('fictitious');
        }

        headerRow.appendChild(headerCell);
    }

    const supplyHeader = document.createElement('div');
    supplyHeader.className = 'solution-cell header';
    supplyHeader.textContent = 'Запасы';
    headerRow.appendChild(supplyHeader);

    table.appendChild(headerRow);

    // Данные
    for (let i = 0; i < n; i++) {
        const row = document.createElement('div');
        row.className = 'solution-row';

        // Заголовок строки
        const rowHeader = document.createElement('div');
        rowHeader.className = 'solution-cell header';
        rowHeader.textContent = `A${i+1}`;

        // Помечаем фиктивного поставщика
        if (data.fictitious_added && data.fictitious_added.type === 'supplier' && i === n - 1) {
            rowHeader.textContent += ' (фикт.)';
            rowHeader.classList.add('fictitious');
        }

        row.appendChild(rowHeader);

        // Ячейки с решениями
        for (let j = 0; j < m; j++) {
            const cell = document.createElement('div');
            cell.className = 'solution-cell';
            cell.id = `cell-${i}-${j}`;

            const cost = costs[i][j];
            const allocation = solution[i][j];

            if (allocation > 0) {
                cell.innerHTML = `
                    <div class="allocation-value">${cost}[${allocation}]</div>
                `;
            } else {
                cell.innerHTML = `
                    <div>${cost} 0</div>
                `;
            }

            // Помечаем фиктивные ячейки
            if (data.fictitious_added) {
                if (data.fictitious_added.type === 'consumer' && j === m - 1) {
                    cell.classList.add('fictitious');
                } else if (data.fictitious_added.type === 'supplier' && i === n - 1) {
                    cell.classList.add('fictitious');
                }
            }

            row.appendChild(cell);
        }

        // Запас
        const supplyCell = document.createElement('div');
        supplyCell.className = 'solution-cell header';
        supplyCell.textContent = data.balanced_supply[i];

        // Помечаем фиктивного поставщика
        if (data.fictitious_added && data.fictitious_added.type === 'supplier' && i === n - 1) {
            supplyCell.classList.add('fictitious');
        }

        row.appendChild(supplyCell);

        table.appendChild(row);
    }

    // Потребности
    const demandRow = document.createElement('div');
    demandRow.className = 'solution-row';

    const demandHeader = document.createElement('div');
    demandHeader.className = 'solution-cell header';
    demandHeader.textContent = 'Потребности';
    demandRow.appendChild(demandHeader);

    for (let j = 0; j < m; j++) {
        const demandCell = document.createElement('div');
        demandCell.className = 'solution-cell header';
        demandCell.textContent = data.balanced_demand[j];

        // Помечаем фиктивного потребителя
        if (data.fictitious_added && data.fictitious_added.type === 'consumer' && j === m - 1) {
            demandCell.classList.add('fictitious');
        }

        demandRow.appendChild(demandCell);
    }

    const emptyEndCell = document.createElement('div');
    emptyEndCell.className = 'solution-cell header';
    emptyEndCell.textContent = '';
    demandRow.appendChild(emptyEndCell);

    table.appendChild(demandRow);

    solutionTable.appendChild(table);
}

// Управление анимацией
function startAnimation() {
    if (currentAnimation) {
        clearInterval(currentAnimation);
    }

    if (animationSteps.length === 0) return;

    currentStepIndex = 0;
    showAnimationStep(currentStepIndex);

    currentAnimation = setInterval(() => {
        if (currentStepIndex < animationSteps.length - 1) {
            currentStepIndex++;
            showAnimationStep(currentStepIndex);
        } else {
            stopAnimation();
            showNotification('Анимация завершена!');
        }
    }, 2000);
}

function stopAnimation() {
    if (currentAnimation) {
        clearInterval(currentAnimation);
        currentAnimation = null;
    }
}

function previousStep() {
    stopAnimation();
    if (currentStepIndex > 0) {
        currentStepIndex--;
        showAnimationStep(currentStepIndex);
    }
}

function nextStep() {
    stopAnimation();
    if (currentStepIndex < animationSteps.length - 1) {
        currentStepIndex++;
        showAnimationStep(currentStepIndex);
    }
}

function resetAnimation() {
    stopAnimation();
    currentStepIndex = 0;
    showAnimationStep(0);
    resetMatrixColors();
}

function resetMatrixColors() {
    const cells = document.querySelectorAll('.solution-cell');
    cells.forEach(cell => {
        cell.classList.remove('active', 'allocated');
    });
}

// Показ шага анимации
function showAnimationStep(stepIndex) {
    if (stepIndex >= animationSteps.length) return;

    const step = animationSteps[stepIndex];
    document.getElementById('currentStep').textContent = stepIndex + 1;

    const actionText = `Шаг ${step.step}: A${step.i + 1} → B${step.j + 1} (${step.quantity} ед.)`;
    document.getElementById('currentAction').textContent = `Текущее действие: ${actionText}`;

    // Обновляем анимационную таблицу
    updateAnimationTable(step);

    // Подсветка текущей ячейки
    resetMatrixColors();
    const currentCell = document.getElementById(`cell-${step.i}-${step.j}`);
    if (currentCell) {
        currentCell.classList.add('active', 'allocation-highlight');

        // Убираем анимацию пульсации через время
        setTimeout(() => {
            currentCell.classList.remove('allocation-highlight');
        }, 1000);
    }

    // Помечаем уже распределенные ячейки
    for (let i = 0; i < step.allocation.length; i++) {
        for (let j = 0; j < step.allocation[i].length; j++) {
            if (step.allocation[i][j] > 0) {
                const cell = document.getElementById(`cell-${i}-${j}`);
                if (cell && !cell.classList.contains('active')) {
                    cell.classList.add('allocated');
                }
            }
        }
    }
}

// Обновление таблицы анимации
function updateAnimationTable(step) {
    const animationTable = document.getElementById('animationTable');

    const tableHTML = `
        <div class="animation-step">
            <div class="step-info">
                Шаг ${step.step}: Распределение из A${step.i + 1} в B${step.j + 1}
            </div>
            <div style="text-align: center; margin-bottom: 15px;">
                <p><strong>Выделено:</strong> ${step.quantity} единиц</p>
                <p><strong>Остаток у A${step.i + 1}:</strong> ${step.supply_remaining[step.i]}</p>
                <p><strong>Остаток у B${step.j + 1}:</strong> ${step.demand_remaining[step.j]}</p>
            </div>
            <div class="animation-step-table">
                ${createAnimationStepTable(step)}
            </div>
        </div>
    `;

    animationTable.innerHTML = tableHTML;
}

// Создание таблицы для шага анимации
function createAnimationStepTable(step) {
    let tableHTML = '';
    const n = step.allocation.length;
    const m = step.allocation[0].length;

    // Заголовки
    tableHTML += '<div class="solution-row">';
    tableHTML += '<div class="solution-cell header"></div>';
    for (let j = 0; j < m; j++) {
        tableHTML += `<div class="solution-cell header">B${j+1}</div>`;
    }
    tableHTML += '</div>';

    // Данные
    for (let i = 0; i < n; i++) {
        tableHTML += '<div class="solution-row">';
        tableHTML += `<div class="solution-cell header">A${i+1}</div>`;

        for (let j = 0; j < m; j++) {
            const allocation = step.allocation[i][j];
            const isActive = i === step.i && j === step.j;
            const cellClass = isActive ? 'solution-cell active' : 'solution-cell';

            tableHTML += `<div class="${cellClass}">${allocation > 0 ? allocation : '0'}</div>`;
        }

        tableHTML += `<div class="solution-cell header">${step.supply_remaining[i]}</div>`;
        tableHTML += '</div>';
    }

    // Потребности
    tableHTML += '<div class="solution-row">';
    tableHTML += '<div class="solution-cell header">Потр.</div>';
    for (let j = 0; j < m; j++) {
        tableHTML += `<div class="solution-cell header">${step.demand_remaining[j]}</div>`;
    }
    tableHTML += '<div class="solution-cell header"></div>';
    tableHTML += '</div>';

    return tableHTML;
}

// Автоматическая проверка баланса при изменении входных данных
document.addEventListener('input', function(e) {
    if (e.target.classList.contains('supply-input') ||
        e.target.classList.contains('demand-input') ||
        e.target.classList.contains('cost-input')) {
        checkBalance();
    }
});

// Обработка Enter в полях ввода
document.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        if (e.target.classList.contains('supply-input') ||
            e.target.classList.contains('demand-input') ||
            e.target.classList.contains('cost-input')) {
            solveProblem();
        }
    }
});