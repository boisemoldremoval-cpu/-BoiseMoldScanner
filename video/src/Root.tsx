import { Composition, Folder } from "remotion";
import { CrawlSpace } from "./CrawlSpace";
import { MoldAd } from "./MoldAd";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="MoldAd"
      component={MoldAd}
      durationInFrames={600}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{
        phone: "(208) XXX-XXXX",
        logo: "",
        beforePhoto: "",
        afterPhoto: "",
      }}
    />
    <Folder name="Footage">
      <Composition
        id="CrawlSpaceBefore"
        component={CrawlSpace}
        durationInFrames={465}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ state: "before" }}
      />
      <Composition
        id="CrawlSpaceAfter"
        component={CrawlSpace}
        durationInFrames={465}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ state: "after" }}
      />
    </Folder>
  </>
);
