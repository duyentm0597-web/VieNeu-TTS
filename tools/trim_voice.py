import subprocess, numpy as np, sys, os, glob
FFMPEG = os.environ.get('FFMPEG_BIN') or 'ffmpeg'
SR=24000
def load(f):
    raw=subprocess.run([FFMPEG,'-v','quiet','-i',f,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(raw,dtype=np.int16).astype(np.float32)/32768
def segs(x,fr=240,th=0.02):
    n=len(x)//fr; env=np.array([np.sqrt(np.mean(x[i*fr:(i+1)*fr]**2)) for i in range(n)])
    on=env>th; out=[]; i=0
    while i<n:
        if on[i]:
            j=i
            while j<n and on[j]: j+=1
            out.append([i*fr,j*fr]); i=j
        else: i+=1
    return out
def trim(x, gap_s):
    s=segs(x)
    if not s: return x
    keep=[s[0]]
    for a,b in s[1:]:
        if (a-keep[-1][1])/SR > gap_s: break
        keep.append([a,b])
    st=max(0,keep[0][0]-int(.03*SR)); en=min(len(x),keep[-1][1]+int(.08*SR))
    y=x[st:en].copy()
    fi=int(.01*SR); fo=int(.06*SR)
    y[:fi]*=np.linspace(0,1,fi); y[-fo:]*=np.linspace(1,0,fo)
    y=np.concatenate([np.zeros(int(.03*SR),np.float32),y,np.zeros(int(.05*SR),np.float32)])
    return y
def save(y,f):
    pcm=(np.clip(y,-1,1)*32767).astype(np.int16).tobytes()
    subprocess.run([FFMPEG,'-v','quiet','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','48k',f],input=pcm,check=True)
if __name__=='__main__':
    d=sys.argv[1]
    for f in sorted(glob.glob(os.path.join(d,'*.mp3'))):
        k=os.path.basename(f)[:-4]
        gap = 0.3 if k[0] in 'mnq' and k[1:3].isdigit() else 0.9
        x=load(f); y=trim(x,gap)
        if len(y) < len(x) - int(.12*SR): print('trim',k,round(len(x)/SR,2),'->',round(len(y)/SR,2))
        save(y,f)
