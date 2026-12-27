use crate::models::SoundKind;
use rodio::{Decoder, OutputStream, Sink};
use std::io::Cursor;

const FOCUS_COMPLETE_WAV: &[u8] = include_bytes!("../assets/audio/focus-complete.wav");
const NAP_COMPLETE_WAV: &[u8] = include_bytes!("../assets/audio/nap-complete.wav");

/// Plays a bundled local WAV chime on a background thread so playback works even
/// when the WebView2 window is minimized, without blocking the caller or timer thread.
pub fn play_chime_async(kind: SoundKind, volume: f64) {
    let clamped = volume.clamp(0.0, 1.0) as f32;
    if clamped <= 0.001 {
        return;
    }
    let bytes: &'static [u8] = match kind {
        SoundKind::Focus => FOCUS_COMPLETE_WAV,
        SoundKind::Nap => NAP_COMPLETE_WAV,
    };

    std::thread::spawn(move || {
        let Ok((_stream, handle)) = OutputStream::try_default() else {
            return;
        };
        let Ok(sink) = Sink::try_new(&handle) else {
            return;
        };
        let Ok(source) = Decoder::new_wav(Cursor::new(bytes)) else {
            return;
        };
        sink.set_volume(clamped);
        sink.append(source);
        sink.sleep_until_end();
    });
}

/// Validates embedded WAV assets can be decoded cleanly (used in unit tests).
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn embedded_wav_assets_are_valid() {
        assert!(Decoder::new_wav(Cursor::new(FOCUS_COMPLETE_WAV)).is_ok());
        assert!(Decoder::new_wav(Cursor::new(NAP_COMPLETE_WAV)).is_ok());
        assert_ne!(FOCUS_COMPLETE_WAV, NAP_COMPLETE_WAV);
    }
}
