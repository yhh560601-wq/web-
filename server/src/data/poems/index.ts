import type { Poem } from "../../../../shared/types.js";
import { otherPoems } from "./other.js";
import { songPoems } from "./song.js";
import { tangPoems } from "./tang.js";

/**
 * 首页与诗库的编辑排序：前六首为“诗海拾贝”的推荐篇目。
 */
export const poemOrder = [
  "wang-wei-shan-ju-qiu-ming",
  "su-shi-shui-diao-ge-tou",
  "tao-yuan-ming-yin-jiu",
  "du-fu-chun-wang",
  "su-shi-ding-feng-bo",
  "shi-jing-jian-jia",
  "li-bai-xing-lu-nan",
  "wang-wei-shi-zhi-sai-shang",
  "zhang-ji-feng-qiao-ye-bo",
  "liu-zong-yuan-jiang-xue",
  "wang-zhihuan-deng-guan-que-lou",
  "wang-changling-chu-sai",
  "wang-wei-song-yuan-er-shi-an-xi",
  "li-bai-jing-ye-si",
  "li-bai-wang-lu-shan-pu-bu",
  "li-bai-huang-he-lou",
  "du-fu-wang-yue",
  "du-fu-chun-ye-xi-yu",
  "bai-juyi-fu-de-gu-yuan-cao",
  "bai-juyi-qian-tang-hu-chun-xing",
  "du-mu-shan-xing",
  "li-shangyin-ye-yu-ji-bei",
  "wang-anshi-bo-chuan-gua-zhou",
  "su-shi-ti-xi-lin-bi",
  "su-shi-yin-hu-shang-chu-qing-hou-yu",
  "li-qingzhao-ru-meng-ling",
  "li-qingzhao-sheng-sheng-man",
  "li-qingzhao-xia-ri-jue-ju",
  "xin-qiji-xi-jiang-yue",
  "xin-qiji-qing-yu-an",
  "lu-you-you-shan-xi-cun",
  "lu-you-bu-suan-zi-yong-mei",
  "wen-tianxiang-guo-ling-ding-yang",
  "lin-sheng-ti-lin-an-di",
  "ma-zhiyuan-tian-jing-sha",
  "zhang-yanghao-shan-po-yang-huai-gu",
  "li-yu-yu-mei-ren",
  "cao-cao-guan-cang-hai",
  "shi-jing-guan-ju",
  "han-yuefu-chang-ge-xing",
  "zheng-xie-zhu-shi",
  "gong-zizhen-ji-hai-za-shi",
  "nalan-xingde-chang-xiang-si",
  "nalan-xingde-mu-lan-hua-ling",
] as const;

const allPoems = [...tangPoems, ...songPoems, ...otherPoems];
const byId = new Map(allPoems.map((poem) => [poem.id, poem]));

export const poems: Poem[] = poemOrder.map((id) => {
  const poem = byId.get(id);
  if (!poem) {
    throw new Error(`诗词数据缺少篇目：${id}`);
  }
  return poem;
});

export function assertPoemDataValid(): void {
  const duplicateIds = allPoems.filter(
    (poem, index) => allPoems.findIndex((item) => item.id === poem.id) !== index,
  );
  if (duplicateIds.length > 0) {
    throw new Error(`诗词 ID 重复：${duplicateIds.map((poem) => poem.id).join(", ")}`);
  }
  if (allPoems.length !== poemOrder.length) {
    throw new Error(
      `存在未纳入排序的诗词：${allPoems
        .filter((poem) => !(poemOrder as readonly string[]).includes(poem.id))
        .map((poem) => poem.id)
        .join(", ")}`,
    );
  }
}
