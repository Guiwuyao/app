let audio: AudioContext | undefined;

export function closeSound() {
    const context = audio;
    audio = undefined;
    if (context && context.state !== 'closed') void context.close().catch(() => {});
}

// 在点击手势内申请音频能力。播放受限时，计时和文字提示仍可独立工作。
export function prepareSound() {
    closeSound();
    try {
        const context = new AudioContext();
        audio = context;
        if (context.state === 'suspended') {
            void context.resume().catch(() => {
                if (audio === context) closeSound();
            });
        }
    } catch {
        closeSound();
    }
}

export function playSound() {
    const context = audio;
    if (!context || context.state !== 'running') return closeSound();
    try {
        const osc = context.createOscillator();
        const gain = context.createGain();
        const now = context.currentTime;
        osc.frequency.setValueAtTime(880, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.onended = () => {
            if (audio === context) closeSound();
        };
        osc.start();
        osc.stop(now + 1);
    } catch {
        closeSound();
    }
}
