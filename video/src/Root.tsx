import { Composition } from "remotion";
import { MoldAd } from "./MoldAd";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MoldAd"
    component={MoldAd}
    durationInFrames={600}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{
      phone: "(208) 412-0899",
      logo: "",
      beforePhoto: "",
      afterPhoto: "",
    }}
  />
);
