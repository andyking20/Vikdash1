import os
import re

GOOGLE_TAG = """<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-C7K755ELBB"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'G-C7K755ELBB');
</script>
"""

def add_tag_to_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Check if tag already exists
    if 'G-C7K755ELBB' in content:
        print(f"Skipping {filepath} (Tag already exists)")
        return

    # Find <head> and insert after
    new_content = re.sub(r'(<head.*?>)', r'\1\n' + GOOGLE_TAG, content, count=1, flags=re.IGNORECASE)
    
    if new_content != content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated {filepath}")
    else:
        print(f"Could not find <head> in {filepath}")

def main():
    directory = '.'
    for filename in os.listdir(directory):
        if filename.endswith('.html'):
            add_tag_to_file(os.path.join(directory, filename))

if __name__ == "__main__":
    main()
