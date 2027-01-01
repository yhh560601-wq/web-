import type { ThemeDefinition } from "../../../shared/types.js";

export const themeCatalog: ThemeDefinition[] = [
  {
    id: "山水",
    label: "山水",
    description: "一山一水，皆成诗境",
    icon: "mountain",
    featured: true,
  },
  {
    id: "田园",
    label: "田园",
    description: "松菊犹存，归去来兮",
    icon: "sprout",
    featured: true,
  },
  {
    id: "思乡",
    label: "思乡怀人",
    description: "月是故乡明",
    icon: "moon",
    featured: true,
  },
  {
    id: "送别",
    label: "送别",
    description: "长亭古道，一杯珍重",
    icon: "send",
    featured: true,
  },
  {
    id: "哲理",
    label: "哲理",
    description: "山重水复，柳暗花明",
    icon: "compass",
    featured: true,
  },
  {
    id: "家国",
    label: "家国",
    description: "一寸丹心，照取汗青",
    icon: "shield",
    featured: true,
  },
  {
    id: "爱情",
    label: "爱情",
    description: "所谓伊人，在水一方",
    icon: "heart",
    featured: true,
  },
  {
    id: "咏物",
    label: "咏物",
    description: "一花一木，皆有风骨",
    icon: "flower",
    featured: true,
  },
  {
    id: "边塞",
    label: "边塞",
    description: "大漠孤烟，长河落日",
    icon: "swords",
    featured: false,
  },
  {
    id: "咏史",
    label: "咏史",
    description: "兴亡过眼，江水东流",
    icon: "landmark",
    featured: false,
  },
  {
    id: "节日",
    label: "节日",
    description: "灯火人间，岁岁年年",
    icon: "sparkles",
    featured: false,
  },
  {
    id: "抒怀",
    label: "抒怀",
    description: "一蓑烟雨，几许清欢",
    icon: "feather",
    featured: false,
  },
];

export const dynastyOrder = [
  "先秦",
  "汉",
  "魏晋",
  "唐",
  "五代",
  "宋",
  "元",
  "明",
  "清",
];

export const hotTerms = ["明月", "春风", "相思", "山水", "王维", "李白"];
