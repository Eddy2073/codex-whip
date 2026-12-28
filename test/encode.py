from pathlib import Path
import audioop,math,wave,json,subprocess
d=Path(".")
meta=json.loads((d/'film/cues.json').read_text())
fs=32000
length=round(meta['total']*fs/meta['fps'])
out=bytearray(length*2)
hits=[c['ms'] for c in meta['calls'] if c['file'].startswith('snap')]
for i,c in enumerate(meta["calls"]):
 lag=c['at']-meta['calls'][i-1]['at'] if c['file'].startswith('puff') else 0
 start=round((c['ms']/1000+lag)*fs)*2
 with wave.open(str(d/'audio'/(c['file']+'.wav')),'rb') as src:
  assert src.getframerate()==fs and src.getnchannels()==1
  b=src.readframes(src.getnframes())
  assert abs(len(b)/64000-c['duration'])<.001
  if c['file'].startswith('puff'):
   j=hits.index(c['ms'])
   if j>0 and hits[j]-hits[j-1]<320:b=audioop.mul(b,2,.8414)
   if j+1<len(hits) and hits[j+1]-hits[j]<320:
    delay=round(((hits[j+1]-hits[j])*.001+.11-lag)*fs)
    data=memoryview(bytearray(b)).cast('h')
    for k in range(max(delay,0),len(data)):data[k]=int(data[k]*max(0,1-(k-delay)/(.045*fs)))
    b=bytes(data)
  b=b[:max(0,len(out)-start)]
  chunk=out[start:start+len(b)]
  out[start:start+len(b)]=audioop.add(chunk,b,2)
print('Mix peak',round(20*math.log10(audioop.max(out,2)/32768),2))
with wave.open(str(d/'film/mix.wav'),'wb') as w:
 w.setparams((1,2,fs,0,'NONE','not compressed'));w.writeframes(out)
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate',str(meta['fps']),'-i',str(d/'film/f%04d.jpg'),'-i',str(d/'film/mix.wav'),'-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','17','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart','-metadata','title=鞭策 Codex · Whip Codex',str(d/'out/Codex-Whip-Preview.mp4')],check=True)
