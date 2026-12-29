import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import {
  AbsoluteFill,
  Easing,
  Img,
  Interactive,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Footage } from "./Footage";

for (const weight of ["600", "700"]) {
  loadFont({
    family: "Barlow Condensed",
    url: staticFile(`fonts/barlow-condensed-latin-${weight}-normal.woff2`),
    weight,
  });
}

export type MoldAdProps = {
  phone: string;
  /** File in public/, e.g. "logo.png". Leave empty to show the name as text. */
  logo: string;
  /** Files in public/, e.g. "before.jpg". Leave empty to use the 3D crawl space. */
  beforePhoto: string;
  afterPhoto: string;
};

const out = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
  easing: Easing.bezier(0.16, 1, 0.3, 1),
} as const;

/** One line of a headline, sliding up from behind its own baseline. */
const Line: React.FC<{ at: number; children: React.ReactNode }> = ({
  at,
  children,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        overflow: "hidden",
        paddingBottom: "0.1em",
        marginBottom: "-0.1em",
      }}
    >
      <div
        style={{
          translate: interpolate(
            frame,
            [at, at + 16],
            ["0px 120%", "0px 0%"],
            out,
          ),
        }}
      >
        {children}
      </div>
    </div>
  );
};

const Headline: React.FC<{
  name: string;
  color?: string;
  until?: number;
  top?: number;
  children: React.ReactNode;
}> = ({ name, color = "#fff8ea", until = 9999, top = 1130, children }) => {
  const frame = useCurrentFrame();
  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top,
        fontSize: 164,
        fontWeight: 700,
        lineHeight: 0.94,
        letterSpacing: "-0.01em",
        color,
        opacity: interpolate(frame, [until - 7, until], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      {children}
    </Interactive.Div>
  );
};

/** Darkens the floor behind the headline so it reads over the footage. */
const Shade: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "linear-gradient(to bottom, rgba(7,6,5,0) 48%, rgba(7,6,5,0.78) 63%, rgba(7,6,5,0.9) 100%)",
    }}
  />
);

const Photo: React.FC<{ src: string }> = ({ src }) => (
  <Img
    src={staticFile(src)}
    style={{
      position: "absolute",
      width: "100%",
      height: "100%",
      objectFit: "cover",
    }}
  />
);

/** The clean side is uncovered left to right by a moving edge. */
const After: React.FC<{ photo: string }> = ({ photo }) => {
  const frame = useCurrentFrame();
  const edge = interpolate(frame, [53, 83], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <>
      <AbsoluteFill style={{ clipPath: `inset(0 ${100 - edge}% 0 0)` }}>
        {photo ? (
          <Photo src={photo} />
        ) : (
          <Footage view="wide" beam={[[0, 0, 0.35]]} switchOn={-1} cleaned />
        )}
        {photo ? <Shade /> : null}
        <Headline
          name="We remove it"
          top={1300}
          color={photo ? "#fff8ea" : "#17201c"}
        >
          We
          <br />
          remove it.
        </Headline>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${edge}%`,
          width: 10,
          marginLeft: -5,
          backgroundColor: "#ffd23f",
          opacity: edge > 0 && edge < 100 ? 1 : 0,
        }}
      />
    </>
  );
};

const CallToAction: React.FC<Pick<MoldAdProps, "phone" | "logo">> = ({
  phone,
  logo,
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#ffd23f",
        color: "#17201c",
        clipPath: `circle(${interpolate(frame, [0, 20], [0, 125], {
          extrapolateRight: "clamp",
          easing: Easing.inOut(Easing.cubic),
        })}% at 50% 40%)`,
      }}
    >
      <Interactive.Div
        name="Business name"
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: 400,
          fontSize: 262,
          fontWeight: 700,
          lineHeight: 0.86,
          letterSpacing: "-0.02em",
        }}
      >
        {logo ? (
          <Img
            src={staticFile(logo)}
            style={{ width: "100%", height: 640, objectFit: "contain" }}
          />
        ) : (
          <>
            <Line at={10}>Boise</Line>
            <Line at={14}>Mold</Line>
            <Line at={18}>Removal</Line>
          </>
        )}
      </Interactive.Div>
      <Interactive.Div
        name="Phone"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1210,
          padding: "44px 80px 52px",
          backgroundColor: "#17201c",
          color: "#fff8ea",
          translate: interpolate(frame, [26, 46], ["-100% 0px", "0% 0px"], out),
        }}
      >
        <div style={{ fontSize: 68, fontWeight: 600, color: "#ffd23f" }}>
          Call today
        </div>
        <div
          style={{
            fontSize: 156,
            fontWeight: 700,
            lineHeight: 1,
            whiteSpace: "nowrap",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {phone}
        </div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const MoldAd: React.FC<MoldAdProps> = ({
  phone,
  logo,
  beforePhoto,
  afterPhoto,
}) => (
  <AbsoluteFill
    style={{ backgroundColor: "#070605", fontFamily: "Barlow Condensed" }}
  >
    <Sequence name="Shot: crawl space" durationInFrames={135}>
      <Footage
        view="wide"
        switchOn={8}
        beam={[
          [8, -0.45, 0.62],
          [58, 0.45, 0.62],
          [112, 0.05, 0.42],
        ]}
      />
      <Shade />
    </Sequence>
    <Sequence name="Shot: joists" from={135} durationInFrames={60}>
      <Footage
        view="joist"
        switchOn={-1}
        beam={[
          [0, -0.35, 0.62],
          [50, 0.2, 0.58],
        ]}
      />
      <Shade />
    </Sequence>
    <Sequence name="Shot: water" from={195} durationInFrames={60}>
      <Footage
        view="water"
        switchOn={-1}
        beam={[
          [0, 0.35, 0.4],
          [45, -0.05, 0.12],
        ]}
      />
      <Shade />
    </Sequence>
    <Sequence name="Shot: post" from={255} durationInFrames={60}>
      <Footage
        view="post"
        switchOn={-1}
        beam={[
          [0, -0.2, 0.68],
          [48, 0.12, 0.25],
        ]}
      />
      <Shade />
    </Sequence>

    <Sequence name="Hook" from={18} durationInFrames={117}>
      <Headline name="Hook headline" until={112}>
        <Line at={0}>Musty smell</Line>
        <Line at={5}>in your</Line>
        <Line at={10}>crawl space?</Line>
      </Headline>
    </Sequence>
    <Sequence name="Sign: joists" from={135} durationInFrames={60}>
      <Headline name="Joists headline" until={58}>
        <Line at={2}>Dark spots</Line>
        <Line at={6}>on the joists</Line>
      </Headline>
    </Sequence>
    <Sequence name="Sign: damp" from={195} durationInFrames={60}>
      <Headline name="Damp headline" until={58}>
        <Line at={2}>Water under</Line>
        <Line at={6}>the house</Line>
      </Headline>
    </Sequence>
    <Sequence name="Sign: posts" from={255} durationInFrames={60}>
      <Headline name="Posts headline" until={58}>
        <Line at={2}>Stains on</Line>
        <Line at={6}>the posts</Line>
      </Headline>
    </Sequence>

    <Sequence name="Before" from={315} durationInFrames={175}>
      {beforePhoto ? (
        <Photo src={beforePhoto} />
      ) : (
        <Footage view="wide" switchOn={-1} beam={[[0, 0, 0.42]]} />
      )}
      <Shade />
      <Headline name="We find it" top={1300}>
        <Line at={4}>We</Line>
        <Line at={8}>find it.</Line>
      </Headline>
    </Sequence>
    <Sequence name="After" from={315} durationInFrames={175}>
      <After photo={afterPhoto} />
    </Sequence>

    <Sequence name="Call to action" from={465} durationInFrames={135}>
      <CallToAction phone={phone} logo={logo} />
    </Sequence>
    <Audio name="Soundtrack" src={staticFile("soundtrack.wav")} />
  </AbsoluteFill>
);
