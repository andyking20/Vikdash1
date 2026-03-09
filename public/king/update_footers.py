import os
import re

directory = r'C:\Users\anike\.gemini\antigravity\scratch\vikdash\export_landing'
files = [f for f in os.listdir(directory) if f.endswith('.html') and f != 'index.html']

# Regex to find the Legal and Company columns in the footer
# We'll replace the entire footer content for simplicity if it matches a pattern, 
# but specifically we want to target the Company and Legal lists.

company_pattern = re.compile(r'<div>\s*<h4 class="text-white font-semibold mb-6">Company</h4>\s*<ul class="space-y-4 text-sm text-\[?#9CA3AF\]?">.*?</ul>\s*</div>', re.DOTALL)
legal_pattern = re.compile(r'<div>\s*<h4 class="text-white font-semibold mb-6">Legal</h4>\s*<ul class="space-y-4 text-sm text-\[?#9CA3AF\]?">.*?</ul>\s*</div>', re.DOTALL)

# Also handle index.html's slightly different tailwind classes if needed, 
# but the script targets the sub-pages which use #9CA3AF mostly.

new_company_html = """<div>
                    <h4 class="text-white font-semibold mb-6">Company</h4>
                    <ul class="space-y-4 text-sm text-[#9CA3AF]">
                        <li><a href="about.html" class="hover:text-white transition-colors">About</a></li>
                        <li><a href="blog.html" class="hover:text-white transition-colors">Blog</a></li>
                        <li><a href="https://www.vikdash.com/contact-us" class="hover:text-white transition-colors">Contact Us</a></li>
                    </ul>
                </div>"""

new_legal_html = """<div>
                    <h4 class="text-white font-semibold mb-6">Legal</h4>
                    <ul class="space-y-4 text-sm text-[#9CA3AF]">
                        <li><a href="https://www.vikdash.com/privacy-policy" class="hover:text-white transition-colors">Privacy Policy</a></li>
                        <li><a href="https://www.vikdash.com/terms-of-service" class="hover:text-white transition-colors">Terms of Service</a></li>
                        <li><a href="https://www.vikdash.com/refund-policy" class="hover:text-white transition-colors">Refund Policy</a></li>
                        <li><a href="https://www.vikdash.com/cancellation-policy" class="hover:text-white transition-colors">Cancellation Policy</a></li>
                        <li><a href="compliance.html" class="hover:text-white transition-colors">Compliance</a></li>
                    </ul>
                </div>"""

# Special handling for compliance.html's legal email update was done manually, 
# but we still need to update its footer.

for filename in files:
    path = os.path.join(directory, filename)
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Replace Company
    content = company_pattern.sub(new_company_html, content)
    # Replace Legal
    content = legal_pattern.sub(new_legal_html, content)
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

print(f"Updated footer links in {len(files)} files.")
