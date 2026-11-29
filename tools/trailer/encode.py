import os, subprocess, sys
src, out, crf = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '18'
shots = sorted(d for d in os.listdir(src) if d.startswith('shot'))
n = [len(os.listdir(f'{src}/{d}')) for d in shots]
F = 0.25
args = ['ffmpeg', '-y', '-loglevel', 'error']
for d in shots: args += ['-framerate', '30', '-i', f'{src}/{d}/%04d.jpg']
g = [f'[{i}:v]settb=1/30,setpts=PTS-STARTPTS,format=yuv420p[s{i}]' for i in range(len(shots))]
g.append('[s0][s1]concat=n=2:v=1:a=0,settb=1/30[a0]')
dur = (n[0] + n[1]) / 30
cur = 'a0'
for i in range(2, len(shots)):
    off = dur - F
    nxt = f'a{i-1}'
    g.append(f'[{cur}][s{i}]xfade=transition=fade:duration={F}:offset={off:.4f},settb=1/30[{nxt}]')
    dur = dur + n[i] / 30 - F
    cur = nxt
args += ['-filter_complex', ';'.join(g), '-map', f'[{cur}]', '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', '-an', out]
print('frames', n, 'expected duration %.2f s' % dur)
subprocess.run(args, check=True)
