#!/usr/bin/env python3
import os
import sys
import subprocess
import time
import webbrowser

def install_dependencies():
    """Checks and installs missing requirements."""
    print("Checking application dependencies...")
    try:
        import flask
        import requests
        import bs4
        print("All dependencies are already installed.")
    except ImportError:
        print("Missing dependencies. Installing from requirements.txt...")
        try:
            subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
            print("Successfully installed dependencies!")
        except Exception as e:
            print(f"Error installing dependencies: {e}")
            print("Please run: pip install -r requirements.txt manually.")
            sys.exit(1)

def run_server():
    """Starts the Flask server and opens the browser."""
    port = 5001
    url = f"http://localhost:{port}"
    
    print("\n" + "="*50)
    print("  TAOBAO POPULAR PRODUCT TRACKER LAUNCHER")
    print("="*50)
    
    # Open the browser after a brief delay to ensure the server starts first
    print(f"Opening browser to {url}...")
    time.sleep(1.5)
    webbrowser.open(url)
    
    # Run the flask application
    try:
        # Start app.py using the current python executable
        subprocess.run([sys.executable, "app.py"])
    except KeyboardInterrupt:
        print("\nStopping Taobao Tracker server. Goodbye!")
    except Exception as e:
        print(f"Error starting server: {e}")

if __name__ == "__main__":
    # Change working directory to script location
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    install_dependencies()
    run_server()
