import os
from flask import Flask, jsonify, request, send_from_directory
from taobao_fetcher import run_scraping_workflow, get_market_news

app = Flask(__name__, static_folder='static', static_url_path='')

# In-memory storage for products and logs
CURRENT_PRODUCTS = []
CURRENT_NEWS = []
LAST_LOGS = []

def initialize_data():
    """Seeds the application with initial data on startup."""
    global CURRENT_PRODUCTS, CURRENT_NEWS, LAST_LOGS
    print("Initializing application data...")
    products, logs = run_scraping_workflow()
    CURRENT_PRODUCTS = products
    LAST_LOGS = logs
    CURRENT_NEWS = get_market_news(products)
    print(f"Data initialized. Loaded {len(CURRENT_PRODUCTS)} products.")

# Ensure data is populated
initialize_data()

@app.route('/')
def index():
    """Serves the dashboard home page."""
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/api/products', methods=['GET'])
def get_products():
    """
    Returns the list of tracked popular products.
    Supports filtering by category and search queries.
    """
    category = request.args.get('category')
    search_query = request.args.get('q')
    sort_by = request.args.get('sort_by', 'searches') # default sort by search volume
    
    filtered_products = CURRENT_PRODUCTS
    
    if category and category != 'All':
        filtered_products = [p for p in filtered_products if p['category'] == category]
        
    if search_query:
        search_query = search_query.lower()
        filtered_products = [p for p in filtered_products if search_query in p['title'].lower() or search_query in p['category'].lower()]
        
    # Apply sorting
    reverse = True
    if sort_by == 'price_low':
        sort_key = lambda x: x['price_rmb']
        reverse = False
    elif sort_by == 'price_high':
        sort_key = lambda x: x['price_rmb']
    elif sort_by in ['searches', 'views', 'reviews', 'add_to_carts', 'purchases', 'conversion_rate', 'trend']:
        sort_key = lambda x: x[sort_by]
    else:
        sort_key = lambda x: x['searches']
        
    sorted_products = sorted(filtered_products, key=sort_key, reverse=reverse)
    return jsonify(sorted_products)

@app.route('/api/news', methods=['GET'])
def get_news():
    """Returns e-commerce news related to the popular products."""
    category = request.args.get('category')
    
    filtered_news = CURRENT_NEWS
    if category and category != 'All':
        filtered_news = [n for n in filtered_news if n['category'] == category]
        
    return jsonify(filtered_news)

@app.route('/api/fetch', methods=['POST', 'GET'])
def fetch_data():
    """
    Triggers a live scrape/fetch from Taobao suggest API.
    Returns the new products list and execution logs.
    """
    global CURRENT_PRODUCTS, CURRENT_NEWS, LAST_LOGS
    products, logs = run_scraping_workflow()
    
    CURRENT_PRODUCTS = products
    LAST_LOGS = logs
    CURRENT_NEWS = get_market_news(products)
    
    return jsonify({
        "status": "success",
        "products_count": len(products),
        "logs": logs,
        "products": products
    })

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """
    Returns aggregated stats for the dashboard.
    Supports filtering by category.
    """
    if not CURRENT_PRODUCTS:
        return jsonify({})
        
    category = request.args.get('category')
    filtered_products = CURRENT_PRODUCTS
    
    if category and category != 'All':
        filtered_products = [p for p in CURRENT_PRODUCTS if p['category'] == category]
        
    if not filtered_products:
        return jsonify({})
        
    total_searches = sum(p['searches'] for p in filtered_products)
    total_views = sum(p['views'] for p in filtered_products)
    total_reviews = sum(p['reviews'] for p in filtered_products)
    total_add_to_carts = sum(p['add_to_carts'] for p in filtered_products)
    total_purchases = sum(p['purchases'] for p in filtered_products)
    
    # Calculate global conversion rates
    conversion_search_to_view = round((total_views / total_searches) * 100, 2) if total_searches > 0 else 0
    conversion_view_to_cart = round((total_add_to_carts / total_views) * 100, 2) if total_views > 0 else 0
    conversion_cart_to_purchase = round((total_purchases / total_add_to_carts) * 100, 2) if total_add_to_carts > 0 else 0
    overall_conversion = round((total_purchases / total_views) * 100, 2) if total_views > 0 else 0
    
    # Category break down (or Product break down if category is specific)
    categories = {}
    if category and category != 'All':
        # If specific category, list products of that category in the chart breakout
        for p in filtered_products:
            # Shorten title for cleaner pie chart legend
            short_title = p['title'].split(" - ")[0][:18] + "..." if " - " in p['title'] else p['title'][:18] + "..."
            categories[short_title] = {
                "count": 1,
                "searches": p['searches'],
                "views": p['views'],
                "purchases": p['purchases']
            }
    else:
        # Default category breakout
        for p in CURRENT_PRODUCTS:
            cat = p['category']
            if cat not in categories:
                categories[cat] = {
                    "count": 0,
                    "searches": 0,
                    "views": 0,
                    "purchases": 0
                }
            categories[cat]["count"] += 1
            categories[cat]["searches"] += p['searches']
            categories[cat]["views"] += p['views']
            categories[cat]["purchases"] += p['purchases']
        
    return jsonify({
        "totals": {
            "searches": total_searches,
            "views": total_views,
            "reviews": total_reviews,
            "add_to_carts": total_add_to_carts,
            "purchases": total_purchases
        },
        "funnel": {
            "searches": total_searches,
            "views": total_views,
            "add_to_carts": total_add_to_carts,
            "purchases": total_purchases
        },
        "conversions": {
            "search_to_view": conversion_search_to_view,
            "view_to_cart": conversion_view_to_cart,
            "cart_to_purchase": conversion_cart_to_purchase,
            "overall": overall_conversion
        },
        "categories": categories,
        "logs": LAST_LOGS
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    print(f"Starting server on http://localhost:{port}...")
    app.run(host='0.0.0.0', port=port, debug=True)
