// Application State
let appState = {
    activeSection: 'overview',
    currentCategory: 'All',
    products: [],
    news: [],
    stats: {},
    logs: [],
    charts: {
        funnel: null,
        category: null,
        modal: null
    }
};

// DOM Elements
const elements = {
    navItems: document.querySelectorAll('.nav-item'),
    sections: document.querySelectorAll('.dashboard-section'),
    sectionTitle: document.getElementById('section-title'),
    catSelector: document.getElementById('category-selector'),
    catPills: document.querySelectorAll('.cat-pill'),
    
    // KPI Values
    valSearches: document.getElementById('val-searches'),
    valViews: document.getElementById('val-views'),
    valCarts: document.getElementById('val-carts'),
    valPurchases: document.getElementById('val-purchases'),
    
    // Elements lists
    overviewHotList: document.getElementById('overview-hot-list'),
    productsGrid: document.getElementById('products-grid'),
    newsGrid: document.getElementById('news-grid'),
    terminalScreen: document.getElementById('terminal-screen'),
    funnelProductSelect: document.getElementById('funnel-product-select'),
    
    // Funnel Visual elements
    funnelSearchesVal: document.getElementById('funnel-searches-val'),
    funnelViewsVal: document.getElementById('funnel-views-val'),
    funnelCartsVal: document.getElementById('funnel-carts-val'),
    funnelPurchasesVal: document.getElementById('funnel-purchases-val'),
    barViews: document.getElementById('bar-views'),
    barCarts: document.getElementById('bar-carts'),
    barPurchases: document.getElementById('bar-purchases'),
    
    pctSearchesToViews: document.getElementById('pct-searches-to-views'),
    pctViewsToCarts: document.getElementById('pct-views-to-carts'),
    pctCartsToPurchases: document.getElementById('pct-carts-to-purchases'),
    dropoffSearchToView: document.getElementById('dropoff-search-to-view'),
    dropoffViewToCart: document.getElementById('dropoff-view-to-cart'),
    dropoffCartToPurchase: document.getElementById('dropoff-cart-to-purchase'),
    
    leakageBounceVal: document.getElementById('leakage-bounce-val'),
    leakageAbandonVal: document.getElementById('leakage-abandon-val'),
    leakageCheckoutVal: document.getElementById('leakage-checkout-val'),
    funnelOverallPct: document.getElementById('funnel-overall-pct'),
    funnelProductPrice: document.getElementById('funnel-product-price'),
    
    // Controls
    triggerSyncBtn: document.getElementById('trigger-sync-btn'),
    lastSyncVal: document.getElementById('last-sync-val'),
    clearTerminalBtn: document.getElementById('clear-terminal-btn'),
    explorerSearch: document.getElementById('explorer-search'),
    explorerSort: document.getElementById('explorer-sort'),
    
    // Modal
    productModal: document.getElementById('product-modal'),
    closeModal: document.getElementById('close-modal'),
    modalDetailContent: document.getElementById('modal-detail-content')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    setupNavigation();
    setupEventListeners();
    fetchDashboardData();
});

// Setup Navigation & Sidebar Click Triggers
function setupNavigation() {
    elements.navItems.forEach(item => {
        item.addEventListener('click', () => {
            const sectionId = item.getAttribute('data-section');
            switchSection(sectionId);
        });
    });
    
    // Handle overview view-all link redirection to product explorer
    document.addEventListener('click', (e) => {
        const viewAllLink = e.target.closest('.view-all-link');
        if (viewAllLink) {
            e.preventDefault();
            const targetSection = viewAllLink.getAttribute('data-target-section');
            switchSection(targetSection);
        }
    });
}

function switchSection(sectionId) {
    appState.activeSection = sectionId;
    
    // Update active state in nav
    elements.navItems.forEach(nav => {
        if (nav.getAttribute('data-section') === sectionId) {
            nav.classList.add('active');
        } else {
            nav.classList.remove('active');
        }
    });
    
    // Update active section visibility
    elements.sections.forEach(section => {
        if (section.id === `section-${sectionId}`) {
            section.classList.add('active');
        } else {
            section.classList.remove('active');
        }
    });
    
    // Update headers and page title based on section
    let title = 'Overview Dashboard';
    if (sectionId === 'explorer') title = 'Product Explorer';
    else if (sectionId === 'funnel') title = 'Funnel Analytics';
    else if (sectionId === 'news') title = 'E-commerce News Updates';
    else if (sectionId === 'terminal') title = 'Scraper Console';
    
    elements.sectionTitle.textContent = title;
    
    // Show/hide category selector (only show on Overview, Explorer, News)
    if (['overview', 'explorer', 'news'].includes(sectionId)) {
        elements.catSelector.style.display = 'flex';
    } else {
        elements.catSelector.style.display = 'none';
    }
    
    // Refresh stats if switching to Overview tab
    if (sectionId === 'overview') {
        fetchOverviewStats();
        renderHotSpotlightList();
    } else if (sectionId === 'funnel') {
        populateFunnelProductSelector();
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Category pills filter
    elements.catSelector.addEventListener('click', (e) => {
        const pill = e.target.closest('.cat-pill');
        if (pill) {
            elements.catPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            appState.currentCategory = pill.getAttribute('data-category');
            
            // Reload category filtered data
            fetchFilteredData();
        }
    });
    
    // Trigger Live Sync
    elements.triggerSyncBtn.addEventListener('click', () => {
        runLiveScrape();
    });
    
    // Clear scraper logs
    elements.clearTerminalBtn.addEventListener('click', () => {
        elements.terminalScreen.innerHTML = `
            <div class="term-line system-line">[SYSTEM] Console log history cleared.</div>
            <div class="term-line blink-line">_</div>
        `;
    });
    
    // Search input
    let searchDebounce;
    elements.explorerSearch.addEventListener('input', () => {
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
            fetchExplorerProducts();
        }, 300);
    });
    
    // Sorting drop-down change
    elements.explorerSort.addEventListener('change', () => {
        fetchExplorerProducts();
    });
    
    // Funnel select dropdown change
    elements.funnelProductSelect.addEventListener('change', (e) => {
        updateFunnelProductAnalysis(e.target.value);
    });
    
    // Modal window controls
    elements.closeModal.addEventListener('click', () => {
        elements.productModal.classList.remove('active');
    });
    elements.productModal.addEventListener('click', (e) => {
        if (e.target === elements.productModal) {
            elements.productModal.classList.remove('active');
        }
    });
}

// Fetch Full Initial Dashboard Data
async function fetchDashboardData() {
    try {
        const statsRes = await fetch('/api/stats');
        const statsData = await statsRes.json();
        
        appState.stats = statsData;
        appState.logs = statsData.logs || [];
        
        // Load initial date formatting
        elements.lastSyncVal.textContent = new Date().toLocaleTimeString();
        
        // Fetch products and news lists
        await fetchFilteredData();
        
        // Populate Funnel selector list
        populateFunnelProductSelector();
        
    } catch (err) {
        console.error("Error loading dashboard data:", err);
        appendTerminalLine("[ERROR] Failed to load data feed from backend server.", "warning-line");
    }
}

// Fetch stats for overview dashboard, optionally filtered by category
async function fetchOverviewStats() {
    try {
        const category = appState.currentCategory;
        const res = await fetch(`/api/stats?category=${category}`);
        const data = await res.json();
        
        // Update KPI card numbers
        updateKPICards(data.totals);
        
        // Re-render graphs with new category stats
        renderOverviewCharts(data);
        
        // Update category chart header text to reflect context
        const chartCard = document.getElementById('categoryChart').closest('.chart-card');
        if (chartCard) {
            const h3 = chartCard.querySelector('.chart-card-header h3');
            const p = chartCard.querySelector('.chart-card-header p');
            if (category === 'All') {
                h3.textContent = 'Trending Search Shares by Category';
                p.textContent = 'Relative distribution of total search volumes';
            } else {
                h3.textContent = `Trending Search Shares in ${category}`;
                p.textContent = `Distribution of search volumes among top ${category} products`;
            }
        }
    } catch (err) {
        console.error("Error fetching filtered overview stats:", err);
    }
}

// Fetch lists filtered by current category selection
async function fetchFilteredData() {
    const promises = [
        fetchExplorerProducts(),
        fetchNewsFeed()
    ];
    
    if (appState.activeSection === 'overview') {
        promises.push(fetchOverviewStats());
    }
    
    await Promise.all(promises);
    
    // If overview is active, render the hot list spotlight too
    if (appState.activeSection === 'overview') {
        renderHotSpotlightList();
    }
}

// Fetch products based on Search, Category, and Sorting criteria
async function fetchExplorerProducts() {
    try {
        const query = elements.explorerSearch.value;
        const sortBy = elements.explorerSort.value;
        const category = appState.currentCategory;
        
        const url = `/api/products?category=${category}&q=${encodeURIComponent(query)}&sort_by=${sortBy}`;
        const res = await fetch(url);
        const products = await res.json();
        
        // If All categories, store in appState
        if (category === 'All' && !query) {
            appState.products = products;
        }
        
        renderProductsGrid(products);
    } catch (err) {
        console.error("Error fetching explorer products:", err);
    }
}

// Fetch E-commerce Industry News Feed
async function fetchNewsFeed() {
    try {
        const category = appState.currentCategory;
        const res = await fetch(`/api/news?category=${category}`);
        const news = await res.json();
        
        if (category === 'All') {
            appState.news = news;
        }
        
        renderNewsGrid(news);
    } catch (err) {
        console.error("Error fetching news updates:", err);
    }
}

// Update the Top 4 KPI Metric Cards on Overview
function updateKPICards(totals) {
    if (!totals) return;
    
    elements.valSearches.textContent = formatNumber(totals.searches);
    elements.valViews.textContent = formatNumber(totals.views);
    elements.valCarts.textContent = formatNumber(totals.add_to_carts);
    elements.valPurchases.textContent = formatNumber(totals.purchases);
}

// Format Numbers with Commas
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
}

// Render the 5 popular products in the spotlight preview
function renderHotSpotlightList() {
    const sorted = [...appState.products]
        .sort((a, b) => b.searches - a.searches)
        .slice(0, 5);
        
    elements.overviewHotList.innerHTML = '';
    
    if (sorted.length === 0) {
        elements.overviewHotList.innerHTML = '<div class="hot-item"><p>No products match current criteria.</p></div>';
        return;
    }
    
    sorted.forEach((p, idx) => {
        const item = document.createElement('div');
        item.className = 'hot-item';
        item.innerHTML = `
            <div class="hot-item-left">
                <span class="rank-badge">0${idx + 1}</span>
                <img src="${p.image_url}" alt="Product" class="hot-item-img">
                <div class="hot-item-info">
                    <h4>${p.title}</h4>
                    <span>${p.category}</span>
                </div>
            </div>
            <div class="hot-item-stats">
                <div class="hot-stat">
                    <span class="hot-stat-val">${formatNumber(p.searches)}</span>
                    <span class="hot-stat-lbl">Searches</span>
                </div>
                <div class="hot-stat">
                    <span class="hot-stat-val">${formatNumber(p.purchases)}</span>
                    <span class="hot-stat-lbl">Purchases</span>
                </div>
                <div class="hot-stat">
                    <span class="hot-stat-val" style="color: ${p.trend >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'}">
                        ${p.trend >= 0 ? '+' : ''}${p.trend}%
                    </span>
                    <span class="hot-stat-lbl">Trending</span>
                </div>
                <button class="hot-item-action-btn" onclick="openProductAnalysisModal('${p.id}')">
                    <i class="fa-solid fa-arrow-up-right-dots"></i>
                </button>
            </div>
        `;
        elements.overviewHotList.appendChild(item);
    });
}

// Render Products Grid in the Explorer Tab
function renderProductsGrid(productsList) {
    elements.productsGrid.innerHTML = '';
    
    if (productsList.length === 0) {
        elements.productsGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 50px 0; color: var(--text-secondary);">
                <i class="fa-solid fa-circle-exclamation" style="font-size: 40px; margin-bottom: 15px; color: var(--taobao-orange);"></i>
                <p>No products found matching the criteria. Try adjusting your filters or run a live scrape sync.</p>
            </div>
        `;
        return;
    }
    
    productsList.forEach(p => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="product-card-img-container">
                <img src="${p.image_url}" alt="${p.title}" class="product-card-img" onerror="this.src='https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300'">
                <span class="product-card-badge">${p.category}</span>
                <span class="product-card-trend ${p.trend >= 0 ? 'positive' : 'negative'}">
                    <i class="fa-solid ${p.trend >= 0 ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down'}"></i>
                    <span>${p.trend >= 0 ? '+' : ''}${p.trend}%</span>
                </span>
            </div>
            <div class="product-card-content">
                <h3 class="product-card-title">${p.title}</h3>
                
                <div class="product-card-price-row">
                    <div class="product-card-price">${p.price_rmb.toFixed(2)}</div>
                    <div class="product-card-conv">
                        <span class="product-card-conv-val">${p.conversion_rate}%</span>
                        <span class="product-card-conv-lbl">Conv. Rate</span>
                    </div>
                </div>
                
                <div class="product-card-metrics">
                    <div class="metric-bar-group">
                        <span class="metric-lbl"><i class="fa-solid fa-magnifying-glass"></i> Searches</span>
                        <span class="metric-val">${p.searches.toLocaleString()}</span>
                    </div>
                    <div class="metric-bar-group">
                        <span class="metric-lbl"><i class="fa-solid fa-eye"></i> Views</span>
                        <span class="metric-val">${p.views.toLocaleString()}</span>
                    </div>
                    <div class="metric-bar-group">
                        <span class="metric-lbl"><i class="fa-solid fa-cart-shopping"></i> Add to Carts</span>
                        <span class="metric-val">${p.add_to_carts.toLocaleString()}</span>
                    </div>
                    <div class="metric-bar-group">
                        <span class="metric-lbl"><i class="fa-solid fa-bag-shopping"></i> Purchases</span>
                        <span class="metric-val">${p.purchases.toLocaleString()}</span>
                    </div>
                </div>
                
                <button class="product-card-btn" onclick="openProductAnalysisModal('${p.id}')">
                    <i class="fa-solid fa-chart-line"></i> Analyze Trends
                </button>
            </div>
        `;
        elements.productsGrid.appendChild(card);
    });
}

// Populate the Funnel Category/Product Picker Select Element
function populateFunnelProductSelector() {
    elements.funnelProductSelect.innerHTML = '';
    
    // Add default options
    const defaultOption = document.createElement('option');
    defaultOption.value = 'global';
    defaultOption.textContent = 'All Products Combined (Global Platform)';
    elements.funnelProductSelect.appendChild(defaultOption);
    
    appState.products.forEach(p => {
        const option = document.createElement('option');
        option.value = p.id;
        option.textContent = `[${p.category}] ${p.title.length > 50 ? p.title.slice(0, 48) + '...' : p.title}`;
        elements.funnelProductSelect.appendChild(option);
    });
    
    // Set default value and trigger update
    elements.funnelProductSelect.value = 'global';
    updateFunnelProductAnalysis('global');
}

// Update the visual Funnel stats based on product selection
function updateFunnelProductAnalysis(productId) {
    let searches = 0;
    let views = 0;
    let carts = 0;
    let purchases = 0;
    let priceText = 'RMB -';
    let overallConversion = '0%';
    
    if (productId === 'global') {
        const f = appState.stats.funnel;
        searches = f.searches;
        views = f.views;
        carts = f.add_to_carts;
        purchases = f.purchases;
        
        const avgPrice = appState.products.reduce((acc, curr) => acc + curr.price_rmb, 0) / (appState.products.length || 1);
        priceText = `¥${avgPrice.toFixed(2)} (Avg)`;
        overallConversion = `${appState.stats.conversions.overall}%`;
    } else {
        const p = appState.products.find(x => x.id === productId);
        if (!p) return;
        searches = p.searches;
        views = p.views;
        carts = p.add_to_carts;
        purchases = p.purchases;
        priceText = `¥${p.price_rmb.toFixed(2)}`;
        overallConversion = `${p.conversion_rate}%`;
    }
    
    // Fill text labels
    elements.funnelSearchesVal.textContent = searches.toLocaleString();
    elements.funnelViewsVal.textContent = views.toLocaleString();
    elements.funnelCartsVal.textContent = carts.toLocaleString();
    elements.funnelPurchasesVal.textContent = purchases.toLocaleString();
    
    // Calculate percentages relative to searches (the funnel mouth)
    const viewPct = searches > 0 ? (views / searches) * 100 : 0;
    const cartPct = searches > 0 ? (carts / searches) * 100 : 0;
    const purchasePct = searches > 0 ? (purchases / searches) * 100 : 0;
    
    // Animate width percentages
    elements.barViews.style.width = `${viewPct}%`;
    elements.barCarts.style.width = `${cartPct}%`;
    elements.barPurchases.style.width = `${purchasePct}%`;
    
    // Show intermediate steps conversions
    const searchToViewRatio = searches > 0 ? (views / searches) * 100 : 0;
    const viewToCartRatio = views > 0 ? (carts / views) * 100 : 0;
    const cartToPurchaseRatio = carts > 0 ? (purchases / carts) * 100 : 0;
    
    elements.pctSearchesToViews.textContent = `${searchToViewRatio.toFixed(1)}% of searches`;
    elements.pctViewsToCarts.textContent = `${viewToCartRatio.toFixed(1)}% of views`;
    elements.pctCartsToPurchases.textContent = `${cartToPurchaseRatio.toFixed(1)}% of carts`;
    
    // Calculate bounce/drop-offs
    elements.dropoffSearchToView.textContent = `Drop-off: ${(100 - searchToViewRatio).toFixed(1)}%`;
    elements.dropoffViewToCart.textContent = `Drop-off: ${(100 - viewToCartRatio).toFixed(1)}%`;
    elements.dropoffCartToPurchase.textContent = `Drop-off: ${(100 - cartToPurchaseRatio).toFixed(1)}%`;
    
    // Leakage details
    const bounceCount = searches - views;
    const abandonCount = views - carts;
    const checkoutCount = carts - purchases;
    
    elements.leakageBounceVal.textContent = `${bounceCount.toLocaleString()} users (${(100 - searchToViewRatio).toFixed(1)}%) searched but bounced before viewing detailed item details.`;
    elements.leakageAbandonVal.textContent = `${abandonCount.toLocaleString()} users (${(100 - viewToCartRatio).toFixed(1)}%) viewed the item but left without adding it to their cart.`;
    elements.leakageCheckoutVal.textContent = `${checkoutCount.toLocaleString()} users (${(100 - cartToPurchaseRatio).toFixed(1)}%) abandoned their shopping cart prior to completing checkout.`;
    
    elements.funnelOverallPct.textContent = overallConversion;
    elements.funnelProductPrice.textContent = priceText;
}

// Render News Grid Cards
function renderNewsGrid(newsList) {
    elements.newsGrid.innerHTML = '';
    
    if (newsList.length === 0) {
        elements.newsGrid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-secondary);">No news updates currently available for this category.</div>';
        return;
    }
    
    newsList.forEach(n => {
        const card = document.createElement('div');
        card.className = 'news-card';
        card.innerHTML = `
            <div>
                <div class="news-card-header">
                    <span class="news-tag ${n.category.toLowerCase()}">${n.category}</span>
                    <span class="news-sentiment ${n.sentiment}">${n.sentiment === 'positive' ? '<i class="fa-solid fa-arrow-trend-up"></i> Bully' : '<i class="fa-solid fa-minus"></i> Steady'}</span>
                </div>
                <h3>${n.title}</h3>
                <p>${n.summary}</p>
            </div>
            <div class="news-card-footer">
                <span class="news-source">${n.source}</span>
                <span>${n.read_time} • ${n.date}</span>
            </div>
        `;
        elements.newsGrid.appendChild(card);
    });
}

// Render Chart.js Overview Graphs
function renderOverviewCharts(data) {
    // 1. Funnel Bar Chart
    const funnelCtx = document.getElementById('funnelChart').getContext('2d');
    if (appState.charts.funnel) {
        appState.charts.funnel.destroy();
    }
    
    const f = data.funnel;
    
    appState.charts.funnel = new Chart(funnelCtx, {
        type: 'bar',
        data: {
            labels: ['Searches', 'Views', 'Add to Carts', 'Purchases'],
            datasets: [{
                label: 'Conversion Count',
                data: [f.searches, f.views, f.add_to_carts, f.purchases],
                backgroundColor: [
                    'rgba(0, 176, 255, 0.65)',
                    'rgba(255, 80, 0, 0.65)',
                    'rgba(156, 39, 176, 0.65)',
                    'rgba(0, 230, 118, 0.65)'
                ],
                borderColor: [
                    '#00b0ff',
                    '#ff5000',
                    '#9c27b0',
                    '#00e676'
                ],
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) label += ': ';
                            label += context.parsed.y.toLocaleString();
                            
                            // Add percentage of top conversion
                            if (context.dataIndex > 0) {
                                const topVal = context.dataset.data[0];
                                const pct = ((context.parsed.y / topVal) * 100).toFixed(1);
                                label += ` (${pct}% of searches)`;
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8' }
                }
            }
        }
    });

    // 2. Category Pie Chart
    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    if (appState.charts.category) {
        appState.charts.category.destroy();
    }
    
    const cats = data.categories;
    const catLabels = Object.keys(cats);
    const catSearchData = catLabels.map(lbl => cats[lbl].searches);
    
    appState.charts.category = new Chart(categoryCtx, {
        type: 'doughnut',
        data: {
            labels: catLabels,
            datasets: [{
                data: catSearchData,
                backgroundColor: [
                    '#00b0ff', // Electronics
                    '#9c27b0', // Fashion
                    '#ff5000', // Cosmetics
                    '#00e676', // Home
                    '#ffea00'  // Food
                ],
                borderWidth: 2,
                borderColor: '#11192c'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#f8fafc', boxWidth: 12, font: { family: 'Plus Jakarta Sans' } }
                }
            },
            cutout: '65%'
        }
    });
}

// Append logs line-by-line to Scraper Terminal Screen
function appendTerminalLine(text, styleClass = "info-line") {
    const timestamp = new Date().toLocaleTimeString();
    
    // Remove the blink line temporarily
    const blinkLine = elements.terminalScreen.querySelector('.blink-line');
    if (blinkLine) blinkLine.remove();
    
    const line = document.createElement('div');
    line.className = `term-line ${styleClass}`;
    line.innerHTML = `<span class="system-line">[${timestamp}]</span> ${text}`;
    elements.terminalScreen.appendChild(line);
    
    // Append back the blink cursor
    const cursor = document.createElement('div');
    cursor.className = 'term-line blink-line';
    cursor.textContent = '_';
    elements.terminalScreen.appendChild(cursor);
    
    // Autoscroll to bottom
    elements.terminalScreen.scrollTop = elements.terminalScreen.scrollHeight;
}

// Run the Live Scraper operation
async function runLiveScrape() {
    if (elements.triggerSyncBtn.classList.contains('spinning')) return;
    
    // Start button spinner
    elements.triggerSyncBtn.classList.add('spinning');
    elements.triggerSyncBtn.querySelector('span').textContent = 'Scraping...';
    
    // Redirect view to Terminal tab so user can see logs output
    switchSection('terminal');
    
    appendTerminalLine("[SYSTEM] Initializing manual live scrape sync pipeline...", "system-line");
    appendTerminalLine("Requesting suggestion keywords and trend indexes from suggest.taobao.com...", "info-line");
    
    try {
        const res = await fetch('/api/fetch', { method: 'POST' });
        const data = await res.json();
        
        if (data.status === 'success') {
            // Print fetched backend logs line by line
            let delay = 150;
            
            for (let i = 0; i < data.logs.length; i++) {
                const logItem = data.logs[i];
                let cssClass = "info-line";
                if (logItem.level === "SUCCESS") cssClass = "success-line";
                else if (logItem.level === "WARNING") cssClass = "warning-line";
                else if (logItem.level === "DEBUG") cssClass = "debug-line";
                
                await new Promise(resolve => setTimeout(resolve, delay));
                appendTerminalLine(`[${logItem.level}] ${logItem.message}`, cssClass);
            }
            
            appendTerminalLine(`[SYSTEM] Live scrape complete. Loaded ${data.products_count} updated products. Redrawing analytics models.`, "success-line");
            
            // Reload all dashboard panels with newly scraped data
            await fetchDashboardData();
            
        } else {
            appendTerminalLine("[ERROR] Scraper endpoint returned unhealthy status.", "warning-line");
        }
    } catch (err) {
        console.error(err);
        appendTerminalLine("[CRITICAL] Fetch query failed. Server unreachable or connection timed out.", "warning-line");
    } finally {
        // Stop spinner
        elements.triggerSyncBtn.classList.remove('spinning');
        elements.triggerSyncBtn.querySelector('span').textContent = 'Run Live Scrape';
    }
}

// Open Product detailed Analysis Modal
function openProductAnalysisModal(productId) {
    const product = appState.products.find(p => p.id === productId);
    if (!product) return;
    
    const content = elements.modalDetailContent;
    content.innerHTML = `
        <div class="modal-product-header">
            <img src="${product.image_url}" alt="${product.title}" class="modal-img">
            <div class="modal-header-info">
                <span class="modal-category">${product.category}</span>
                <h2>${product.title}</h2>
                <div class="modal-price">${product.price_rmb.toFixed(2)}</div>
            </div>
        </div>
        
        <div class="modal-grid-stats">
            <div class="modal-stat-box">
                <span class="modal-stat-lbl">Views</span>
                <span class="modal-stat-val">${product.views.toLocaleString()}</span>
            </div>
            <div class="modal-stat-box">
                <span class="modal-stat-lbl">Add To Cart</span>
                <span class="modal-stat-val">${product.add_to_carts.toLocaleString()}</span>
            </div>
            <div class="modal-stat-box">
                <span class="modal-stat-lbl">Purchases</span>
                <span class="modal-stat-val" style="color: var(--accent-green)">${product.purchases.toLocaleString()}</span>
            </div>
            <div class="modal-stat-box">
                <span class="modal-stat-lbl">Conversion Rate</span>
                <span class="modal-stat-val" style="color: var(--accent-blue)">${product.conversion_rate}%</span>
            </div>
            <div class="modal-stat-box">
                <span class="modal-stat-lbl">Total Reviews</span>
                <span class="modal-stat-val">${product.reviews.toLocaleString()}</span>
            </div>
            <div class="modal-stat-box">
                <span class="modal-stat-lbl">7D Trend Index</span>
                <span class="modal-stat-val" style="color: ${product.trend >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'}">
                    ${product.trend >= 0 ? '+' : ''}${product.trend}%
                </span>
            </div>
        </div>
        
        <div class="modal-chart-area">
            <h3>7-Day Taobao Search Popularity History</h3>
            <div class="modal-chart-wrapper">
                <canvas id="modalTrendChart"></canvas>
            </div>
        </div>
    `;
    
    elements.productModal.classList.add('active');
    
    // Generate dates for the last 7 days
    const labels = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        labels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
    }
    
    // Initialize Modal History Chart
    setTimeout(() => {
        const modalCtx = document.getElementById('modalTrendChart').getContext('2d');
        if (appState.charts.modal) {
            appState.charts.modal.destroy();
        }
        
        appState.charts.modal = new Chart(modalCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Search Volume Index',
                    data: product.history,
                    borderColor: 'rgb(255, 80, 0)',
                    backgroundColor: 'rgba(255, 80, 0, 0.1)',
                    borderWidth: 3,
                    tension: 0.3,
                    fill: true,
                    pointBackgroundColor: 'rgb(255, 80, 0)',
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#94a3b8' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#94a3b8' }
                    }
                }
            }
        });
    }, 50);
}
