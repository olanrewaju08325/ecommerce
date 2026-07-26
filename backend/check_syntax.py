import py_compile
import sys

files = [
    r"app/models/wishlist.py",
    r"app/models/bundle.py",
    r"app/models/storefront.py",
    r"app/models/product.py",
    r"app/models/__init__.py",
    r"app/admin/routers/superadmin.py",
    r"app/admin/routers/billing.py",
]

errors = False
for f in files:
    try:
        py_compile.compile(f, doraise=True)
        print(f + " OK")
    except py_compile.PyCompileError as e:
        print("ERROR IN " + f)
        print(e)
        errors = True

if errors:
    sys.exit(1)
