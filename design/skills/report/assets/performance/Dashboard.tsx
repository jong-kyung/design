import { Shimmer } from '@nkzw/design';
import { ClockIcon } from '@phosphor-icons/react/Clock';
import { HeadphonesIcon } from '@phosphor-icons/react/Headphones';
import { MusicNotesIcon } from '@phosphor-icons/react/MusicNotes';
import './performance.css';
export function Album() {
  return (
    <svg aria-hidden="true" className="nkzw-album" viewBox="0 0 128 128">
      <circle cx="84" cy="41" fill="#fff2c7" r="23" />
      <path d="M-2 72 26 48 54 71 89 53 131 71V130H-2" fill="#562883" opacity=".34" />
      <path d="M-2 77 25 69 43 73 75 42 110 73 130 78V130H-2" fill="#55327d" opacity=".73" />
      <path d="M55 62 75 42 91 57 79 52 74 56 71 51" fill="#ffe1cc" />
      <path d="M0 75Q26 72 39 80T93 73L128 53V128H0Z" fill="#342765" />
      <path d="M0 86H128V128H0Z" fill="#ffbaa0" />
      <path d="M0 89H88L39 92H107L56 95H76L0 99Z" fill="#f88b85" />
      <path
        d="M0 77 38 91 20 92 55 97 10 102 81 106 30 109 0 109M128 79 94 92 113 93 78 100 101 101 69 105 128 103Z"
        fill="#332263"
      />
      <path d="M0 98 66 117 105 102 128 99V128H0Z" fill="#201948" />
    </svg>
  );
}
export function Dashboard({
  complete,
  error = false,
  ready,
}: {
  complete: boolean;
  error?: boolean;
  ready: boolean;
}) {
  return (
    <div className="nkzw-music">
      <div className="nkzw-track">
        <Shimmer loading={!ready}>
          <Album />
        </Shimmer>
        <div className="nkzw-song">
          <Shimmer loading={!ready}>
            <strong>Afterglow</strong>
          </Shimmer>
          <Shimmer loading={!ready}>
            <small>Pacific Avenue</small>
          </Shimmer>
          <Shimmer loading={!ready}>
            <span aria-hidden="true" className="nkzw-wave">
              {Array.from({ length: 38 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    height: Math.round(4 + Math.abs(Math.sin(i * 9) * Math.cos(i * 0.16)) * 22),
                  }}
                />
              ))}
            </span>
          </Shimmer>
        </div>
      </div>
      <div className="nkzw-track-stats">
        <Shimmer loading={!ready}>
          <HeadphonesIcon /> 42 min
        </Shimmer>
        <Shimmer loading={!ready}>
          <MusicNotesIcon /> 12 tracks
        </Shimmer>
      </div>
      <Shimmer loading={!complete && !error}>
        {error ? (
          'History unavailable'
        ) : (
          <>
            <ClockIcon /> Last played yesterday
          </>
        )}
      </Shimmer>
    </div>
  );
}
