import os
import re

king_dir = r"C:\Users\anike\.gemini\antigravity\scratch\vikdash\public\king"
files = [f for f in os.listdir(king_dir) if f.endswith('.html')]

# Map of filenames in king_dir
internal_files = set(files)

def fix_links(content):
    # 1. Fix relative links to .html files that exist in the directory
    # Find href="something.html" but NOT absolute or http
    def replace_internal(match):
        href = match.group(1)
        if not href.startswith('http') and not href.startswith('/') and href.endswith('.html'):
            if href in internal_files:
                return f'href="/king/{href}"'
        return match.group(0)

    content = re.sub(r'href="([^"]+\.html)"', replace_internal, content)
    
    # 2. Fix style.css and script.js if relative
    content = content.replace('href="style.css"', 'href="/king/style.css"')
    content = content.replace('src="script.js"', 'src="/king/script.js"')
    
    # 3. Fix links that point to the root but should point to the main app routes
    # (Optional, but good for consistency)
    content = content.replace('href="https://www.vikdash.com/privacy-policy"', 'href="/privacy-policy"')
    content = content.replace('href="https://www.vikdash.com/terms-of-service"', 'href="/terms-of-service"')
    content = content.replace('href="https://www.vikdash.com/refund-policy"', 'href="/refund-policy"')
    content = content.replace('href="https://www.vikdash.com/cancellation-policy"', 'href="/cancellation-policy"')
    content = content.replace('href="https://www.vikdash.com/contact-us"', 'href="/contact-us"')
    content = content.replace('href="https://www.vikdash.com/login"', 'href="/login"')
    
    return content

for filename in files:
    path = os.path.join(king_dir, filename)
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    new_content = fix_links(content)
    
    if new_content != content:
        print(f"Updating {filename}...")
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new_content)

print("Done.")
