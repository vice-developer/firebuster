import os
import glob

def fix_js_ips():
    base_dir = r"c:\Users\sjd01\OneDrive\Escritorio\FIREBUSTER_code\firebuster\frontend\static\js"
    js_files = glob.glob(os.path.join(base_dir, "*.js"))
    
    for file_path in js_files:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
            
        old_content = content
        
        # 1. Replace double-quoted occurrences
        content = content.replace('"http://127.0.0.1:8000', '"http://" + window.location.hostname + ":8000')
        
        # 2. Replace single-quoted occurrences
        content = content.replace("'http://127.0.0.1:8000", "'http://' + window.location.hostname + ':8000'")
        
        # 3. Replace backtick-quoted occurrences
        content = content.replace("`http://127.0.0.1:8000", "`http://${window.location.hostname}:8000")
        
        if content != old_content:
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(content)
            print(f"Fixed IPs in {os.path.basename(file_path)}")

if __name__ == "__main__":
    fix_js_ips()
    print("Done!")
