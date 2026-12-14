from pathlib import Path
import numpy as np, wave, re, subprocess, tempfile
from piper_tts import PiperVoice
root=Path(__file__).resolve().parents[1]
voice=PiperVoice.load(str(root.parent/'data/voices/ru_RU-denis-medium.onnx'))
def convert(src,dest,fx,rate='64k'):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(src),'-af',fx,'-b:a',rate,str(root/'assets'/dest)],check=True)
with tempfile.TemporaryDirectory() as tmp:
    wav=Path(tmp)/'dry.wav'
    for i,msg in enumerate(re.findall(r'"([^"]+)"',(root/'messages.js').read_text(encoding='utf-8'))):
        with wave.open(str(wav),'wb') as f:voice.synthesize_wav(msg,f)
        convert(wav,f'tape{i}.mp3','highpass=f=250,lowpass=f=3950,acompressor=threshold=0.1:ratio=3,volume=1.6','48k')
    sr=32000
    beat=60/73
    size=int(sr*beat*64)
    mix=np.zeros(size)
    rng=np.random.default_rng(42)
    def note(at,key,beats,kind,gain):
        t=np.arange(int(sr*beat*beats))/sr
        a=2*np.pi*440*(2**((key-69)/12))
        ph=a*t
        if kind=='sax':
            ph+=.018*a*np.exp(-t*18)+.21*np.sin(t*31)*np.minimum(1,t*3)
            z=sum(np.sin(ph*n+0.12*n)*h for n,h in enumerate([0,1,.48,.21,.23,.11,.08,.04,.05,.02]))
            z=z*(1-np.exp(-19*t))*np.exp(-.32*t)*(1+.045*np.sin(32*t))+rng.standard_normal(len(t))*.011
        elif kind=='bass':
            z=(np.sin(ph)+.39*np.sin(2*ph)*np.exp(-3*t)+.18*np.sin(ph*3))*np.exp(-2.6*t)
        elif kind=='piano':
            z=(np.sin(ph+1.25*np.sin(2*ph)*np.exp(-5*t))+.23*np.sin(2.004*ph)+.1*np.sin(3.008*ph))*np.exp(-2.7*t)
        else:
            z=np.diff(rng.normal(size=len(t)+1))*np.exp(-13*t)
        start=int(at*sr*beat)
        env=np.minimum(1,t*120)*np.minimum(1,(t[-1]-t)*(9 if kind=='sax' else 24))
        mix[(start+np.arange(len(t)))%size]+=gain*z*env
    chords=[(38,[53,57,60,64]),(43,[53,59,62,69]),(36,[52,55,59,62]),(41,[52,57,60,67]),(35,[50,53,57,64]),(40,[50,56,60,65]),(33,[48,52,55,59]),(33,[48,52,54,60])]
    melody=[(1.66,69,.65),(2.6,72,1.3),(4.33,71,1.9),(6.66,67,.8),(8,64,2.4),(11.66,62,.45),(12.33,64,1.24),(14,60,1.4),(17.65,65,.66),(18.66,69,1.1),(20,68,1.8),(22,65,.66),(23,62,.8),(24,60,3.55),(29,64,.55),(30,67,.93),(31,69,.7),(32,76,1.65),(34,72,1.2),(35.66,69,.5),(36.33,71,1.4),(38,67,.76),(40,64,2.15),(43.66,60,.55),(44.33,62,.62),(45.33,64,1.7),(49,65,.62),(49.68,64,1.2),(51.33,62,.65),(52.5,59,1),(54,56,1.33),(56,57,3.4)]
    for j,(r,ch) in enumerate(chords*2):
        for k,offset in enumerate([0,2.65]):
            for h,p in enumerate(ch):note(j*4+offset+.018*h,p,2.4 if not k else 1.24,'piano',.043 if not k else .025)
        for k in range(4):
            note(j*4+k,[r,r+7,r+12,(chords[(j+1)%8][0]-1)][k],.94,'bass',.15)
            note(j*4+k,1,.67,'hat',.017 if k%2 else .009)
            if k%2:note(j*4+k+.67,1,.29,'hat',.006)
    for t,p,l in melody:note(t,p,l,'sax',.088)
    for delay,vol in [(.14,.14),(.32,.08),(.44,.07)]:mix+=np.roll(mix,int(sr*delay))*vol
    with wave.open(str(wav),'wb') as f:
        f.setparams((1,2,sr,0,'NONE',''));f.writeframes(np.int16(26500*np.tanh(mix*1.6)).tobytes())
    convert(wav,'nocturne.mp3','lowpass=f=7900','96k')
    print("Audio ready")