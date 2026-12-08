import ssl

import requests

# ruleid: ums-tls-verify-off
requests.get("https://x", verify=False)
# ruleid: ums-tls-verify-off
ctx = ssl._create_unverified_context()
s = requests.Session()
# ruleid: ums-tls-verify-off
s.get("https://x", verify=False)
# ruleid: ums-tls-verify-off
s.verify = False
c = ssl.create_default_context()
# ruleid: ums-tls-verify-off
c.verify_mode = ssl.CERT_NONE
# ok: ums-tls-verify-off
requests.get("https://x", timeout=10)
# ok: ums-tls-verify-off
s.verify = "/etc/ssl/ca.pem"
