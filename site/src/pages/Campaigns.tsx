import { PageMeta } from "../components/PageMeta";
import { CampaignCards } from "../campaigns/CampaignCards";

export default function Campaigns() {
  return (
    <>
      <PageMeta
        title="Chiến dịch"
        description="Những chiêu lừa đang lan truyền, gom từ nhiều tin báo giống nhau, kèm việc bạn nên làm."
      />
      <CampaignCards />
    </>
  );
}
