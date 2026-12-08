import os
import subprocess
import sys

name = sys.argv[1]
# ruleid: ums-shell-true-built-command
subprocess.run(f"echo {name}", shell=True)
# ruleid: ums-shell-true-built-command
subprocess.check_output("ls " + name, shell=True)
# ruleid: ums-shell-true-built-command
subprocess.run("ls {}".format(name), shell=True)
# ruleid: ums-shell-true-built-command
os.system(f"rm {name}")
# ruleid: ums-shell-true-built-command
os.popen("cat %s" % name)


def built_first(x):
    cmd = "ls " + x
    # ruleid: ums-shell-true-built-command
    subprocess.run(cmd, shell=True)


def formatted_first(x):
    cmd = "ls {}".format(x)
    # ruleid: ums-shell-true-built-command
    return subprocess.run(cmd, shell=True)


# ok: ums-shell-true-built-command
subprocess.run(["echo", name])
# ruleid: ums-shell-true-built-command
subprocess.run(["rea", "analyze", name], shell=True)
# ok: ums-shell-true-built-command
subprocess.run("echo fixed", shell=True)
# ok: ums-shell-true-built-command
subprocess.run("ls " + "x", shell=True)
# ok: ums-shell-true-built-command
os.system("uptime")
# ok: ums-shell-true-built-command
subprocess.run(f"echo {name}".split())
