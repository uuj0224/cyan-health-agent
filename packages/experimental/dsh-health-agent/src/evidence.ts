/** 循证知识库 —— 数据与逻辑分离，扩充维度只需在此加规则。 */

export type EvidenceStrength = 'strong' | 'medium' | 'weak' | 'strong-cv / weak-general'

export type EvidenceDimension = 'sleep' | 'hydration' | 'nutrition' | 'exercise' | 'habit'

export interface EvidenceRule {
  id: string
  dimension: EvidenceDimension
  recommendation: string
  strength: EvidenceStrength
  source: string
}

export const EVIDENCE_RULES: EvidenceRule[] = [
  { id: 'sleep-duration', dimension: 'sleep', recommendation: '18–64 岁成人每晚 7–9 小时', strength: 'strong', source: 'National Sleep Foundation 共识（Hirshkowitz et al. 2015, Sleep Health）；AASM/SRS 联合共识：规律睡眠 ≥7 小时' },
  { id: 'sleep-regularity', dimension: 'sleep', recommendation: '固定起床与入睡时间，规律优先于补觉', strength: 'medium', source: '睡眠卫生共识（sleep hygiene）' },
  { id: 'sleep-caffeine', dimension: 'sleep', recommendation: '下午晚些时候（约 14:00 后）避免咖啡因', strength: 'medium', source: '睡眠卫生共识；咖啡因半衰期研究' },
  { id: 'water-total', dimension: 'hydration', recommendation: '每日总水摄入：男性约 3.7 L、女性约 2.7 L（含食物水分）', strength: 'strong', source: 'NASEM / IOM 2005, Dietary Reference Intakes for Water' },
  { id: 'water-drink', dimension: 'hydration', recommendation: '建议主动饮水约 1.5 L/天，少量多次', strength: 'strong', source: 'EFSA 2010, Scientific Opinion on Dietary Reference Values for Water' },
  { id: 'water-morning', dimension: 'hydration', recommendation: '起床后补一杯水（仅作习惯锚点，不宣称特殊健康功效）', strength: 'weak', source: '无强 RCT 支持' },
  { id: 'fish-oil', dimension: 'nutrition', recommendation: '海洋 omega-3 降低心血管事件风险，获益主要在心血管高危人群，普通健康人群常规补充证据有限，不夸大', strength: 'strong-cv / weak-general', source: 'JAHA 2020 更新 meta 分析（13 RCTs, 127 477 人）' },
  { id: 'meals-regular', dimension: 'nutrition', recommendation: '三餐规律，不跳过正餐', strength: 'medium', source: '营养流行病学与临床营养指南' },
  { id: 'supplement-caution', dimension: 'nutrition', recommendation: '补充剂不替代均衡饮食；剂量与相互作用需咨询医生/药师', strength: 'strong', source: '膳食补充剂通用安全原则' },
  { id: 'aerobic', dimension: 'exercise', recommendation: '每周 150–300 分钟中等强度有氧运动', strength: 'strong', source: 'WHO 2020 Guidelines on Physical Activity and Sedentary Behaviour' },
  { id: 'strength', dimension: 'exercise', recommendation: '每周 ≥2 次力量训练', strength: 'strong', source: 'WHO 2020 身体活动指南' },
  { id: 'sedentary', dimension: 'exercise', recommendation: '每 30–60 分钟起身活动，减少久坐', strength: 'medium', source: '久坐行为与健康研究；WHO 2020' },
  { id: 'habit-context', dimension: 'habit', recommendation: '新行为在相同情境下重复，平均约 66 天（18–254 天）形成自动性——提醒节奏宜固定情境', strength: 'strong', source: 'Lally et al. 2010, European Journal of Social Psychology 40(6)' },
  { id: 'habit-stacking', dimension: 'habit', recommendation: '把新习惯「挂」在已有习惯上（如刷牙后→喝一杯水），更易坚持', strength: 'medium', source: 'implementation intentions（Gollwitzer）；habit stacking' },
]
