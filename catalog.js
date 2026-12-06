export const needs = {
  starter: 'Mới bắt đầu', daily: 'Bữa ăn hằng ngày', treats: 'Ăn thưởng',
  combo: 'Ăn uống & vui chơi', play: 'Vui chơi', feeding: 'Dụng cụ ăn uống', clean: 'Vệ sinh'
}
export const speciesNames = { dog: 'Chó', cat: 'Mèo', all: 'Chó & mèo' }

export const catalogGroups = {
  food: 'Hộp đồ ăn & dinh dưỡng',
  supplies: 'Vật phẩm & phụ kiện',
  flexible: 'Combo & tùy chọn linh hoạt'
}
export const foodStages = { '': 'Không áp dụng', young: 'Chó/mèo con', adult: 'Chó/mèo trưởng thành' }
export const intervals = { 14: 'Mỗi 2 tuần', 28: 'Mỗi 4 tuần' }
export const groupOf = product => product.group || (product.kind === 'refill' ? 'flexible' : 'supplies')
export const isRecurring = p => p?.active && p.stock > 0 && p.recurring === true
