// 天幕经纪人：夜空奇迹 - 核心逻辑脚本
// ============================================

// 游戏常量定义
const SEASON_CONFIG = {
    offSeason: { name: '淡季', price: 180, multiplier: 1 },
    peakSeason: { name: '旺季', price: 280, multiplier: 1 },
    holiday: { name: '节假日', price: 0, multiplier: 2 }
};

const ORDER_TYPES = {
    small: { name: '小型订单', minDrones: 100, maxDrones: 300, risk: 'low', riskName: '低' },
    medium: { name: '中型订单', minDrones: 300, maxDrones: 800, risk: 'medium', riskName: '中' },
    large: { name: '大型订单', minDrones: 800, maxDrones: 2000, risk: 'high', riskName: '高' },
    superLarge: { name: '超大型订单', minDrones: 2000, maxDrones: 5000, risk: 'extreme', riskName: '极高' }
};

const LEVEL_CONFIG = {
    'C': { name: 'C级', canAccept: ['small', 'medium'] },
    'B': { name: 'B级', canAccept: ['small', 'medium', 'large'] },
    'A': { name: 'A级', canAccept: ['small', 'medium', 'large', 'superLarge'] }
};

const CLIENT_NAMES = [
    '万科地产开业庆典', '碧桂园品牌发布会', '恒大集团年会', '保利地产开盘仪式',
    '腾讯科技年会', '阿里巴巴周年庆', '字节跳动产品发布', '华为新品发布会',
    '小米科技发布会', '京东618晚会', '天猫双11盛典', '抖音创作者大会',
    '央视春晚分会场', '湖南卫视跨年晚会', '浙江卫视春晚', '东方卫视盛典',
    '某汽车品牌新车发布', '某手机品牌旗舰发布', '某航空公司周年庆', '某银行开业庆典'
];

// 游戏状态
let gameState = {
    money: 500000,
    reputation: 70,
    level: 'C',
    drones: { current: 1000, max: 2000 },
    season: 'offSeason',
    currentOrder: null,
    orderList: [],
    riskResistance: 0,
    preparation: { approved: false, selectedDroneCount: 0, selectedSeason: 'offSeason' },
    simulation: { riskSolved: false, riskIgnored: false, riskFailed: false }
};

// 存档系统
function saveGame() {
    try {
        localStorage.setItem('skyBrokerGame', JSON.stringify(gameState));
        showToast('💾 游戏已保存！', 'success');
        addLog('游戏进度已保存到本地。');
    } catch (e) {
        showToast('❌ 保存失败：' + e.message, 'error');
    }
}

function loadGame() {
    try {
        const saved = localStorage.getItem('skyBrokerGame');
        if (saved) {
            const loadedState = JSON.parse(saved);
            gameState = { ...gameState, ...loadedState };
            if (loadedState.drones) gameState.drones = { ...gameState.drones, ...loadedState.drones };
            if (loadedState.preparation) gameState.preparation = { ...gameState.preparation, ...loadedState.preparation };
            if (loadedState.simulation) gameState.simulation = { ...gameState.simulation, ...loadedState.simulation };
            addLog('📂 已加载上次游戏进度。');
        }
    } catch (e) {
        console.error('加载存档失败:', e);
        addLog('⚠️ 加载存档失败，使用新游戏。', 'warning');
    }
}

// UI更新函数
function updateStatusBar() {
    document.getElementById('money-display').textContent = `¥${gameState.money.toLocaleString()}`;
    document.getElementById('drones-display').textContent = `${gameState.drones.current}/${gameState.drones.max}`;
    document.getElementById('season-display').textContent = SEASON_CONFIG[gameState.season].name;
    document.getElementById('reputation-display').textContent = gameState.reputation;
    document.getElementById('level-display').textContent = gameState.level;
}

function addLog(message, type = 'normal') {
    const logContent = document.getElementById('log-content');
    const entry = document.createElement('p');
    entry.className = `log-entry ${type}`;
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    entry.textContent = `[${timeStr}] ${message}`;
    logContent.appendChild(entry);
    logContent.scrollTop = logContent.scrollHeight;
    while (logContent.children.length > 50) {
        logContent.removeChild(logContent.firstChild);
    }
}

function showToast(message, type = 'normal') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => { toast.classList.remove('show'); }, 3000);
}

function showPanel(panelId) {
    document.querySelectorAll('.panel').forEach(panel => panel.classList.remove('active'));
    document.getElementById(panelId).classList.add('active');
    document.querySelectorAll('.menu-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.panel === panelId) btn.classList.add('active');
    });
}

// 订单系统
function generateOrders() {
    gameState.orderList = [];
    const availableTypes = LEVEL_CONFIG[gameState.level].canAccept;
    for (let i = 0; i < 3; i++) {
        const order = generateSingleOrder(availableTypes);
        gameState.orderList.push(order);
    }
    renderOrders();
    addLog('📋 已生成新的订单列表，请查看接单大厅。');
}

function generateSingleOrder(availableTypes) {
    const typeKey = availableTypes[Math.floor(Math.random() * availableTypes.length)];
    const typeConfig = ORDER_TYPES[typeKey];
    const droneCount = Math.floor(Math.random() * (typeConfig.maxDrones - typeConfig.minDrones + 1)) + typeConfig.minDrones;
    const clientName = CLIENT_NAMES[Math.floor(Math.random() * CLIENT_NAMES.length)];
    const deadline = Math.floor(Math.random() * 5) + 3;
    
    const seasonConfig = SEASON_CONFIG[gameState.season];
    let unitPrice = seasonConfig.price;
    if (gameState.season === 'holiday') unitPrice = 180 * 2;
    
    const totalRevenue = droneCount * unitPrice;
    const totalCost = Math.floor(totalRevenue * 0.5);
    const profit = totalRevenue - totalCost;
    
    return {
        id: Date.now() + Math.random().toString(36).substr(2, 9),
        clientName, type: typeKey, typeName: typeConfig.name, droneCount, deadline,
        risk: typeConfig.risk, riskName: typeConfig.riskName,
        unitPrice, totalRevenue, totalCost, profit
    };
}

function renderOrders() {
    const container = document.getElementById('orders-container');
    container.innerHTML = '';
    gameState.orderList.forEach((order, index) => {
        const card = createOrderCard(order, index);
        container.appendChild(card);
    });
}

function createOrderCard(order, index) {
    const card = document.createElement('div');
    card.className = 'order-card';
    card.innerHTML = `
        <div class="client-name">${order.clientName}</div>
        <span class="order-type ${order.type}">${order.typeName}</span>
        <div class="order-detail">需求无人机：<span>${order.droneCount} 架</span></div>
        <div class="order-detail">完成时限：<span>${order.deadline} 天</span></div>
        <div class="order-detail">单价：<span>¥${order.unitPrice}/架</span></div>
        <div class="order-detail">总营收：<span>¥${order.totalRevenue.toLocaleString()}</span></div>
        <div class="profit">预计利润：¥${order.profit.toLocaleString()}</div>
        <span class="risk ${order.risk}">风险等级：${order.riskName}</span>
        <div class="order-actions">
            <button class="btn btn-primary" onclick="acceptOrder('${order.id}')">✅ 接受订单</button>
            <button class="btn btn-secondary" onclick="rejectOrder('${order.id}')">❌ 拒绝</button>
        </div>
    `;
    return card;
}

function acceptOrder(orderId) {
    if (gameState.currentOrder) {
        showToast('❌ 你已有正在进行的订单！完成后再承接新订单。', 'error');
        return;
    }
    const order = gameState.orderList.find(o => o.id === orderId);
    if (!order) return;
    
    if (gameState.drones.current < order.droneCount) {
        showToast(`❌ 可用无人机数量不足！当前仅${gameState.drones.current}架，订单需要${order.droneCount}架。`, 'error');
        addLog(`⚠️ 警告：可用无人机数量不足！当前仅${gameState.drones.current}架，订单需要${order.droneCount}架，请先扩容无人机。`, 'warning');
        return;
    }
    
    gameState.currentOrder = order;
    gameState.orderList = gameState.orderList.filter(o => o.id !== orderId);
    renderOrders();
    
    showToast('✅ 订单接受成功！', 'success');
    addLog(`🎉 你接下了【${order.clientName}】的订单！需求${order.droneCount}架无人机，预计利润¥${order.profit.toLocaleString()}，需在${order.deadline}天内完成。`, 'success');
    
    showPanel('preparation');
    updatePreparationPanel();
}

function rejectOrder(orderId) {
    gameState.orderList = gameState.orderList.filter(o => o.id !== orderId);
    const availableTypes = LEVEL_CONFIG[gameState.level].canAccept;
    const newOrder = generateSingleOrder(availableTypes);
    gameState.orderList.push(newOrder);
    renderOrders();
    showToast('已拒绝订单，已刷新新订单。', 'normal');
}

// 准备阶段
function updatePreparationPanel() {
    const order = gameState.currentOrder;
    if (!order) {
        document.getElementById('prep-order-info').innerHTML = '<p>当前没有进行中的订单。</p>';
        return;
    }
    
    document.getElementById('prep-order-info').innerHTML = `
        <div class="mgmt-section">
            <h3>📋 订单信息</h3>
            <div class="info-grid">
                <div class="info-item"><span class="label">客户：</span>${order.clientName}</div>
                <div class="info-item"><span class="label">需求无人机：</span>${order.droneCount} 架</div>
                <div class="info-item"><span class="label">单价：</span>¥${order.unitPrice}/架</div>
                <div class="info-item"><span class="label">总营收：</span>¥${order.totalRevenue.toLocaleString()}</div>
                <div class="info-item"><span class="label">总成本：</span>¥${order.totalCost.toLocaleString()}</div>
                <div class="info-item"><span class="label">预计利润：</span>¥${order.profit.toLocaleString()}</div>
            </div>
        </div>
    `;
    
    document.getElementById('prep-drone-count').value = order.droneCount;
    document.getElementById('prep-season').value = gameState.season;
    
    gameState.preparation.approved = false;
    document.getElementById('approval-result').innerHTML = '';
    document.getElementById('approval-result').className = '';
    document.getElementById('goto-simulation-btn').style.display = 'none';
}

function submitApproval() {
    const order = gameState.currentOrder;
    if (!order) {
        showToast('❌ 当前没有进行中的订单！', 'error');
        return;
    }
    
    const droneCount = parseInt(document.getElementById('prep-drone-count').value);
    const selectedSeason = document.getElementById('prep-season').value;
    
    if (droneCount < order.droneCount) {
        showToast('❌ 审批失败！拟使用无人机数量少于订单需求。', 'error');
        const resultDiv = document.getElementById('approval-result');
        resultDiv.innerHTML = '❌ 审批失败！拟使用无人机数量少于订单需求，无法通过空域审批。';
        resultDiv.className = 'error';
        return;
    }
    
    if (droneCount > gameState.drones.current) {
        showToast('❌ 拟使用无人机数量超过可用数量！', 'error');
        return;
    }
    
    gameState.preparation = { approved: true, selectedDroneCount: droneCount, selectedSeason: selectedSeason };
    
    const resultDiv = document.getElementById('approval-result');
    resultDiv.innerHTML = '✅ 空域审批通过！可进入模拟飞行阶段。';
    resultDiv.className = 'success';
    showToast('✅ 空域审批通过！', 'success');
    addLog('✅ 空域审批通过！可进入模拟飞行阶段。', 'success');
    
    document.getElementById('goto-simulation-btn').style.display = 'inline-block';
}

// 模拟飞行
function startSimulation() {
    if (!gameState.preparation.approved) {
        showToast('❌ 请先通过空域审批！', 'error');
        return;
    }
    
    showPanel('simulation');
    gameState.simulation = { riskSolved: false, riskIgnored: false, riskFailed: false };
    
    document.getElementById('risk-event').style.display = 'none';
    document.getElementById('simulation-result').style.display = 'none';
    document.getElementById('performance-canvas').style.display = 'none';
    document.getElementById('performance-result').style.display = 'none';
    document.getElementById('start-performance-btn').style.display = 'none';
    document.getElementById('simulation-progress').style.display = 'block';
    
    runSimulationProgress();
}

function runSimulationProgress() {
    let progress = 0;
    const progressFill = document.getElementById('progress-fill');
    const progressPercent = document.getElementById('progress-percent');
    
    const interval = setInterval(() => {
        progress += Math.random() * 15 + 5;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            setTimeout(() => { triggerRiskEvent(); }, 500);
        }
        progressFill.style.width = progress + '%';
        progressPercent.textContent = Math.floor(progress) + '%';
    }, 200);
}

function triggerRiskEvent() {
    const order = gameState.currentOrder;
    if (!order) return;
    
    const riskProbs = { low: 0.1, medium: 0.3, high: 0.5, extreme: 0.5 };
    const riskCosts = { low: 500, medium: 2000, high: 5000, extreme: 5000 };
    const riskDescriptions = {
        low: '个别无人机电池电量不足，需更换',
        medium: '部分无人机路径冲突，需调整',
        high: '空域风速超标，需增加备机',
        extreme: '空域风速超标，需增加备机'
    };
    
    const riskLevel = order.risk;
    const hasRisk = Math.random() < riskProbs[riskLevel];
    
    if (hasRisk) {
        document.getElementById('risk-event').style.display = 'block';
        document.getElementById('risk-description').innerHTML = `
            <strong>⚠️ ${riskDescriptions[riskLevel]}</strong><br>
            解决成本：¥${riskCosts[riskLevel].toLocaleString()}
        `;
        gameState.simulation.riskCost = riskCosts[riskLevel];
        gameState.simulation.riskLevel = riskLevel;
    } else {
        simulationPassed();
    }
}

function solveRisk() {
    const cost = gameState.simulation.riskCost;
    if (gameState.money < cost) {
        showToast('❌ 资金不足！无法解决风险。', 'error');
        return;
    }
    
    gameState.money -= cost;
    gameState.simulation.riskSolved = true;
    updateStatusBar();
    
    document.getElementById('risk-event').style.display = 'none';
    showToast('✅ 风险已解决！', 'success');
    addLog(`💰 花费¥${cost.toLocaleString()}解决了模拟飞行中的风险。`, 'success');
    simulationPassed();
}

function ignoreRisk() {
    gameState.simulation.riskIgnored = true;
    document.getElementById('risk-event').style.display = 'none';
    
    const failProb = 0.5 - (gameState.riskResistance / 100);
    const failed = Math.random() < failProb;
    
    if (failed) {
        gameState.simulation.riskFailed = true;
        showToast('❌ 模拟失败！表演可能出现瑕疵。', 'error');
        addLog('❌ 模拟失败！表演可能出现瑕疵，口碑将扣除10分。', 'error');
    } else {
        showToast('✅ 硬扛成功！模拟通过。', 'success');
        addLog('💪 硬扛风险成功！模拟飞行通过。', 'success');
    }
    
    simulationPassed();
}

function simulationPassed() {
    document.getElementById('simulation-result').style.display = 'block';
    document.getElementById('simulation-result-text').textContent = '✅ 模拟飞行通过！可以开始正式表演。';
    document.getElementById('start-performance-btn').style.display = 'inline-block';
}

function startPerformance() {
    document.getElementById('simulation-progress').style.display = 'none';
    document.getElementById('risk-event').style.display = 'none';
    document.getElementById('simulation-result').style.display = 'none';
    document.getElementById('start-performance-btn').style.display = 'none';
    
    const canvas = document.getElementById('performance-canvas');
    canvas.style.display = 'block';
    
    drawDronePerformance(canvas);
    
    setTimeout(() => { showSettlement(); }, 5000);
}

function drawDronePerformance(canvas) {
    const ctx = canvas.getContext('2d');
    const order = gameState.currentOrder;
    
    canvas.width = canvas.offsetWidth;
    canvas.height = 400;
    
    const droneCount = Math.min(order.droneCount, 500);
    const drones = [];
    
    for (let i = 0; i < droneCount; i++) {
        drones.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, targetX: 0, targetY: 0 });
    }
    
    let frame = 0;
    const shapes = ['heart', 'logo', 'circle'];
    const currentShape = shapes[Math.floor(Math.random() * shapes.length)];
    
    function animate() {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const time = frame * 0.02;
        
        drones.forEach((drone, i) => {
            const angle = (i / droneCount) * Math.PI * 2;
            
            if (currentShape === 'heart') {
                const t = angle;
                drone.targetX = centerX + 8 * (16 * Math.pow(Math.sin(t), 3));
                drone.targetY = centerY - 8 * (13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t));
            } else if (currentShape === 'circle') {
                drone.targetX = centerX + Math.cos(angle + time) * 120;
                drone.targetY = centerY + Math.sin(angle + time) * 120;
            } else {
                const row = Math.floor(i / Math.sqrt(droneCount));
                const col = i % Math.sqrt(droneCount);
                drone.targetX = centerX + (col - Math.sqrt(droneCount)/2) * 15;
                drone.targetY = centerY + (row - Math.sqrt(droneCount)/2) * 15;
            }
            
            drone.x += (drone.targetX - drone.x) * 0.05;
            drone.y += (drone.targetY - drone.y) * 0.05;
            
            ctx.beginPath();
            ctx.arc(drone.x, drone.y, 2, 0, Math.PI * 2);
            ctx.fillStyle = `hsl(${(i / droneCount) * 360}, 100%, 70%)`;
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(drone.x, drone.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${(i / droneCount) * 360}, 100%, 70%, 0.3)`;
            ctx.fill();
        });
        
        frame++;
        if (frame < 300) requestAnimationFrame(animate);
    }
    
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    animate();
}

function showSettlement() {
    const order = gameState.currentOrder;
    if (!order) return;
    
    let finalProfit = order.profit;
    let reputationChange = 0;
    
    if (gameState.simulation.riskIgnored && gameState.simulation.riskFailed) {
        finalProfit = Math.floor(order.profit * 0.8);
        reputationChange = -10;
    }
    
    gameState.money += finalProfit;
    gameState.reputation += reputationChange;
    gameState.reputation = Math.max(0, Math.min(100, gameState.reputation));
    
    updateStatusBar();
    
    document.getElementById('performance-canvas').style.display = 'none';
    document.getElementById('performance-result').style.display = 'block';
    
    const settlementInfo = document.getElementById('settlement-info');
    settlementInfo.innerHTML = `
        <div class="settlement-item"><span>订单营收</span><span>¥${order.totalRevenue.toLocaleString()}</span></div>
        <div class="settlement-item"><span>表演成本</span><span>¥${order.totalCost.toLocaleString()}</span></div>
        ${gameState.simulation.riskSolved ? `<div class="settlement-item"><span>风险处理费用</span><span>¥${gameState.simulation.riskCost.toLocaleString()}</span></div>` : ''}
        ${gameState.simulation.riskIgnored && gameState.simulation.riskFailed ? `<div class="settlement-item" style="color: var(--danger-color);"><span>表演瑕疵扣减</span><span>-20%</span></div>` : ''}
        <div class="settlement-item"><span>最终利润</span><span>¥${finalProfit.toLocaleString()}</span></div>
        <div class="settlement-item"><span>口碑变化</span><span style="color: ${reputationChange >= 0 ? 'var(--success-color)' : 'var(--danger-color)'}">${reputationChange >= 0 ? '+' : ''}${reputationChange}</span></div>
    `;
    
    addLog(`🎉 表演完成！本次营收¥${order.totalRevenue.toLocaleString()}，最终利润¥${finalProfit.toLocaleString()}，口碑变化：${reputationChange >= 0 ? '+' : ''}${reputationChange}`, 'success');
}

function confirmSettlement() {
    gameState.currentOrder = null;
    gameState.preparation = { approved: false, selectedDroneCount: 0, selectedSeason: 'offSeason' };
    gameState.simulation = { riskSolved: false, riskIgnored: false, riskFailed: false };
    
    showToast('✅ 订单结算完成！', 'success');
    addLog(`💰 订单结算完成！当前资金¥${gameState.money.toLocaleString()}，可用无人机${gameState.drones.current}/${gameState.drones.max}。`);
    showPanel('game-log');
}

// 公司管理
function updateCompanyMgmtPanel() {
    document.getElementById('mgmt-drones').textContent = `${gameState.drones.current}/${gameState.drones.max}`;
    document.getElementById('mgmt-level').textContent = gameState.level;
    document.getElementById('mgmt-reputation').textContent = gameState.reputation;
    document.getElementById('mgmt-risk-resist').textContent = `${gameState.riskResistance}%`;
    
    const expandCount = parseInt(document.getElementById('expand-count').value) || 0;
    document.getElementById('expand-cost').textContent = `预计花费：¥${(expandCount * 1000).toLocaleString()}`;
}

function expandDrones() {
    const count = parseInt(document.getElementById('expand-count').value);
    if (!count || count <= 0) { showToast('❌ 请输入有效的扩容数量！', 'error'); return; }
    if (gameState.drones.current + count > gameState.drones.max) { showToast(`❌ 超过最大限制！最多还能扩容${gameState.drones.max - gameState.drones.current}架。`, 'error'); return; }
    
    const cost = count * 1000;
    if (gameState.money < cost) { showToast('❌ 资金不足！', 'error'); return; }
    
    gameState.money -= cost;
    gameState.drones.current += count;
    updateStatusBar();
    updateCompanyMgmtPanel();
    showToast(`✅ 成功扩容${count}架无人机！`, 'success');
    addLog(`📈 公司扩容：新增${count}架无人机，花费¥${cost.toLocaleString()}。当前拥有${gameState.drones.current}架无人机。`, 'success');
}

// 设备商店
function updateShopPanel() {
    const batteryCount = parseInt(document.getElementById('battery-count').value) || 0;
    document.getElementById('battery-cost').textContent = `小计：¥${(batteryCount * 50).toLocaleString()}`;
}

function buyBattery() {
    const count = parseInt(document.getElementById('battery-count').value);
    if (!count || count <= 0) { showToast('❌ 请输入有效的购买数量！', 'error'); return; }
    
    const cost = count * 50;
    if (gameState.money < cost) { showToast('❌ 资金不足！', 'error'); return; }
    
    gameState.money -= cost;
    gameState.riskResistance = Math.min(50, gameState.riskResistance + count * 1);
    updateStatusBar();
    updateShopPanel();
    showToast(`✅ 成功购买${count}个备用电池！`, 'success');
    addLog(`🛒 购买${count}个备用电池，花费¥${cost.toLocaleString()}。风险抵抗能力提升至${gameState.riskResistance}%。`, 'success');
}

// 时段切换
function switchSeason(season) {
    gameState.season = season;
    const seasonConfig = SEASON_CONFIG[season];
    let unitPrice = seasonConfig.price;
    let priceDisplay = `${unitPrice}元/架`;
    
    if (season === 'holiday') {
        unitPrice = 180 * 2;
        priceDisplay = `360元/架（淡季节假日）或560元/架（旺季节假日）`;
    }
    
    document.getElementById('current-season-display').textContent = seasonConfig.name;
    document.getElementById('current-price-display').textContent = unitPrice;
    
    updateStatusBar();
    showToast(`✅ 已切换至${seasonConfig.name}！`, 'success');
    addLog(`📅 当前时段已切换为${seasonConfig.name}，无人机单价调整为${priceDisplay}。`);
}

// 事件监听和初始化
document.addEventListener('DOMContentLoaded', function() {
    // 加载存档
    loadGame();
    updateStatusBar();
    
    // 菜单按钮点击事件
    document.querySelectorAll('.menu-btn[data-panel]').forEach(btn => {
        btn.addEventListener('click', function() {
            const panelId = this.dataset.panel;
            showPanel(panelId);
            
            if (panelId === 'order-hall' && gameState.orderList.length === 0) {
                generateOrders();
            }
            if (panelId === 'company-mgmt') {
                updateCompanyMgmtPanel();
            }
            if (panelId === 'device-shop') {
                updateShopPanel();
            }
        });
    });
    
    // 保存游戏按钮
    document.getElementById('save-game-btn').addEventListener('click', saveGame);
    
    // 刷新订单按钮
    document.getElementById('refresh-orders-btn').addEventListener('click', generateOrders);
    
    // 提交审批按钮
    document.getElementById('submit-approval-btn').addEventListener('click', submitApproval);
    
    // 进入模拟飞行按钮
    document.getElementById('goto-simulation-btn').addEventListener('click', startSimulation);
    
    // 风险处理按钮
    document.getElementById('solve-risk-btn').addEventListener('click', solveRisk);
    document.getElementById('ignore-risk-btn').addEventListener('click', ignoreRisk);
    
    // 开始表演按钮
    document.getElementById('start-performance-btn').addEventListener('click', startPerformance);
    
    // 确认结算按钮
    document.getElementById('confirm-settlement-btn').addEventListener('click', confirmSettlement);
    
    // 扩容无人机按钮
    document.getElementById('expand-drones-btn').addEventListener('click', expandDrones);
    document.getElementById('expand-count').addEventListener('input', updateCompanyMgmtPanel);
    
    // 购买电池按钮
    document.getElementById('buy-battery-btn').addEventListener('click', buyBattery);
    document.getElementById('battery-count').addEventListener('input', updateShopPanel);
    
    // 时段切换按钮
    document.querySelectorAll('.btn-season').forEach(btn => {
        btn.addEventListener('click', function() {
            switchSeason(this.dataset.season);
        });
    });
    
    // 季节选择变化监听
    document.getElementById('prep-season').addEventListener('change', function() {
        const warning = document.getElementById('season-warning');
        warning.style.display = this.value === 'holiday' ? 'block' : 'none';
    });
});
