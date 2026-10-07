import subprocess
import time

proc = subprocess.Popen([r"C:\Users\cromero\Desktop\standalone\Curator.exe"])
for i in range(15):
    time.sleep(1)
    poll = proc.poll()
    print(f"Second {i+1}: poll = {poll}")
    if poll is not None:
        break
