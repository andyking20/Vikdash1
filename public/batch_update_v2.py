import os
import re

directory = r'C:\Users\anike\.gemini\antigravity\scratch\vikdash\export_landing'
files = [f for f in os.listdir(directory) if f.endswith('.html')]

# 1. Update Headers globally
for filename in files:
    filepath = os.path.join(directory, filename)
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Features
    content = content.replace('href="#features"', 'href="features.html"')
    # Marco AI
    content = content.replace('href="#marco-ai"', 'href="marko-ai.html"')
    # Pricing
    content = content.replace('href="#pricing"', 'href="pricing.html"')
    
    # Experience (Special case)
    if filename == 'index.html':
        content = content.replace('href="#experience"', 'href="#experience"')
        # Rename the section ID to 'experience' for consistency
        content = content.replace('id="experience-grid-static"', 'id="experience"')
    else:
        content = content.replace('href="#experience"', 'href="index.html#experience"')
        content = content.replace('href="index.html#experience-grid-static"', 'href="index.html#experience"')

    # Correct email
    content = content.replace('support@vigidash.com', 'support@vikidash.com')

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

# 2. Specific updates for index.html (Remove Pricing)
index_path = os.path.join(directory, 'index.html')
with open(index_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip = False
for line in lines:
    if '<!-- PRICING -->' in line:
        skip = True
        continue
    if skip and '<!-- FOOTER -->' in line:
        skip = False
    if not skip:
        new_lines.append(line)

with open(index_path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print("Batch update complete.")
