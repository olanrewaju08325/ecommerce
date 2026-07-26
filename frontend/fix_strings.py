import sys
import os

files = [
    r'c:\Users\user\ecommerce\frontend\src\app\admin\superadmin\page.tsx',
    r'c:\Users\user\ecommerce\frontend\src\app\admin\settings\advanced\page.tsx'
]

for f in files:
    if os.path.exists(f):
        with open(f, 'r', encoding='utf-8') as file:
            content = file.read()
        
        # Replace literal backslashed backticks and dollar signs
        content = content.replace(r'\`', '`').replace(r'\${', '${')
        
        with open(f, 'w', encoding='utf-8') as file:
            file.write(content)
        print(f"Fixed {f}")
    else:
        print(f"Not found: {f}")
