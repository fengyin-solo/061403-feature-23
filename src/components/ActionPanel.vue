<template>
  <div class="action-panel">
    <h3 class="panel-title">行动</h3>
    
    <div class="weather-forecast" :class="forecastClass">
      <span class="forecast-icon">{{ forecastIcon }}</span>
      <span class="forecast-text">{{ forecastText }}</span>
      <span class="forecast-accuracy">准确率: {{ Math.round(forecastAccuracy * 100) }}%</span>
    </div>

    <div class="preparation-status">
      <div class="prep-item">
        <span>🏕️ 营地</span>
        <div class="prep-dots">
          <span v-for="i in 3" :key="i" class="dot" :class="{ active: shelterLevel >= i }"></span>
        </div>
      </div>
      <div class="prep-item">
        <span>🔥 燃料</span>
        <div class="prep-dots">
          <span v-for="i in 3" :key="i" class="dot fuel" :class="{ active: extraFuel >= i }"></span>
        </div>
      </div>
      <div class="prep-item">
        <span>🧥 衣物</span>
        <div class="prep-dots">
          <span v-for="i in 3" :key="i" class="dot clothes" :class="{ active: warmClothes >= i }"></span>
        </div>
      </div>
      <div class="prep-total">
        消耗降低: <strong>{{ Math.round(consumptionReduction * 100) }}%</strong>
      </div>
    </div>

    <div v-if="isNight" class="night-warning">
      <span>🌙 夜晚无法外出活动，请保持温暖！</span>
    </div>

    <h4 class="sub-title">收集 & 生存</h4>
    <div class="actions-grid">
      <button 
        class="action-btn" 
        :class="{ disabled: isNight || gameOver }"
        @click="$emit('chop')"
      >
        <span class="btn-icon">🪓</span>
        <span class="btn-text">砍柴</span>
        <span class="btn-cost">-5 体温</span>
      </button>
      <button 
        class="action-btn" 
        :class="{ disabled: isNight || gameOver }"
        @click="$emit('hunt')"
      >
        <span class="btn-icon">🏹</span>
        <span class="btn-text">狩猎</span>
        <span class="btn-cost">-8 体温</span>
        <span class="btn-hint">成功率: {{ Math.round(huntRate * 100) }}%</span>
      </button>
      <button 
        class="action-btn" 
        :class="{ disabled: isNight || gameOver || !canCraft }"
        @click="$emit('craft')"
      >
        <span class="btn-icon">🔨</span>
        <span class="btn-text">制作工具</span>
        <span class="btn-cost">-6 体温</span>
        <span class="btn-hint">需要: 2🪵 + 1🦊</span>
      </button>
      <button 
        class="action-btn fire-btn" 
        :class="{ disabled: !canFire || gameOver }"
        @click="$emit('fire')"
      >
        <span class="btn-icon">🔥</span>
        <span class="btn-text">生火</span>
        <span class="btn-cost">-3 木头</span>
        <span class="btn-hint">+25~45 热量</span>
      </button>
      <button 
        class="action-btn food-btn" 
        :class="{ disabled: food <= 0 || gameOver }"
        @click="$emit('eat')"
      >
        <span class="btn-icon">🍖</span>
        <span class="btn-text">进食</span>
        <span class="btn-cost">-1 食物</span>
        <span class="btn-hint">+5~15 体温</span>
      </button>
    </div>

    <h4 class="sub-title">避险准备</h4>
    <div class="actions-grid">
      <button 
        class="action-btn prep-btn" 
        :class="{ disabled: isNight || gameOver || !canReinforce }"
        @click="$emit('reinforce')"
      >
        <span class="btn-icon">🏕️</span>
        <span class="btn-text">加固营地</span>
        <span class="btn-cost">-4 体温</span>
        <span class="btn-hint">需要: 3🪵 + 2🦊</span>
        <span class="btn-effect">暴风雪 -10%</span>
      </button>
      <button 
        class="action-btn prep-btn fuel-prep-btn" 
        :class="{ disabled: isNight || gameOver || !canStockpile }"
        @click="$emit('stockpile')"
      >
        <span class="btn-icon">🔥</span>
        <span class="btn-text">储备燃料</span>
        <span class="btn-cost">-3 体温</span>
        <span class="btn-hint">需要: 5🪵</span>
        <span class="btn-effect">次日+15热量</span>
      </button>
      <button 
        class="action-btn prep-btn clothes-prep-btn" 
        :class="{ disabled: isNight || gameOver || !canSew }"
        @click="$emit('sew')"
      >
        <span class="btn-icon">🧥</span>
        <span class="btn-text">缝制衣物</span>
        <span class="btn-cost">-5 体温</span>
        <span class="btn-hint">需要: 3🦊 + 1🔨</span>
        <span class="btn-effect">暴风雪 -12%</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  isNight: { type: Boolean, default: false },
  gameOver: { type: Boolean, default: false },
  canFire: { type: Boolean, default: false },
  canCraft: { type: Boolean, default: false },
  huntRate: { type: Number, default: 0.3 },
  food: { type: Number, default: 0 },
  weatherForecast: { type: String, default: 'clear' },
  shelterLevel: { type: Number, default: 0 },
  extraFuel: { type: Number, default: 0 },
  warmClothes: { type: Number, default: 0 },
  consumptionReduction: { type: Number, default: 0 },
  forecastAccuracy: { type: Number, default: 0.5 },
  canReinforce: { type: Boolean, default: false },
  canStockpile: { type: Boolean, default: false },
  canSew: { type: Boolean, default: false }
})

defineEmits(['chop', 'hunt', 'craft', 'fire', 'eat', 'reinforce', 'stockpile', 'sew'])

const forecastIcon = computed(() => {
  const map = { clear: '☀️', cloudy: '⛅', blizzard: '❄️' }
  return map[props.weatherForecast] || '☀️'
})

const forecastText = computed(() => {
  const map = {
    clear: '今夜晴朗',
    cloudy: '今夜多云',
    blizzard: '暴风雪警报！'
  }
  return map[props.weatherForecast] || '今夜晴朗'
})

const forecastClass = computed(() => ({
  'forecast-clear': props.weatherForecast === 'clear',
  'forecast-cloudy': props.weatherForecast === 'cloudy',
  'forecast-blizzard': props.weatherForecast === 'blizzard'
}))
</script>

<style scoped>
.action-panel {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 15px;
  padding: 20px;
  backdrop-filter: blur(10px);
  border: 2px solid rgba(255, 255, 255, 0.2);
}

.panel-title {
  color: white;
  font-size: 18px;
  margin-bottom: 15px;
  text-align: center;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
}

.sub-title {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  margin: 15px 0 10px;
  padding-bottom: 5px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.weather-forecast {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px;
  border-radius: 10px;
  margin-bottom: 12px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  transition: all 0.3s ease;
}

.forecast-clear {
  background: linear-gradient(135deg, rgba(255, 200, 100, 0.3), rgba(255, 150, 50, 0.2));
  border-color: rgba(255, 200, 100, 0.5);
}

.forecast-cloudy {
  background: linear-gradient(135deg, rgba(150, 150, 180, 0.4), rgba(100, 100, 130, 0.3));
  border-color: rgba(150, 150, 180, 0.6);
}

.forecast-blizzard {
  background: linear-gradient(135deg, rgba(100, 150, 200, 0.5), rgba(50, 100, 180, 0.4));
  border-color: rgba(100, 150, 255, 0.7);
  animation: pulse-warning 1.5s ease-in-out infinite;
}

@keyframes pulse-warning {
  0%, 100% { box-shadow: 0 0 5px rgba(100, 150, 255, 0.4); }
  50% { box-shadow: 0 0 20px rgba(100, 150, 255, 0.8); }
}

.forecast-icon {
  font-size: 32px;
}

.forecast-text {
  color: white;
  font-weight: bold;
  font-size: 15px;
}

.forecast-accuracy {
  color: rgba(255, 255, 255, 0.7);
  font-size: 11px;
}

.preparation-status {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  padding: 10px 12px;
  margin-bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.prep-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
}

.prep-dots {
  display: flex;
  gap: 4px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  transition: all 0.3s ease;
}

.dot.active {
  background: #4a90d9;
  border-color: #6ab0ff;
  box-shadow: 0 0 6px rgba(100, 160, 255, 0.6);
}

.dot.fuel.active {
  background: #ff6600;
  border-color: #ff9933;
  box-shadow: 0 0 6px rgba(255, 100, 50, 0.6);
}

.dot.clothes.active {
  background: #50c878;
  border-color: #70e090;
  box-shadow: 0 0 6px rgba(80, 200, 120, 0.6);
}

.prep-total {
  text-align: center;
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
}

.prep-total strong {
  color: #6ab0ff;
  font-size: 14px;
}

.night-warning {
  background: rgba(50, 50, 100, 0.8);
  border: 1px solid rgba(100, 100, 200, 0.5);
  border-radius: 10px;
  padding: 10px;
  margin-bottom: 15px;
  text-align: center;
  color: #a0c4ff;
  font-size: 14px;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.action-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 15px 10px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.05));
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 12px;
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.action-btn:hover:not(.disabled) {
  transform: translateY(-3px);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.1));
  box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
}

.action-btn:active:not(.disabled) {
  transform: translateY(-1px);
}

.action-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.fire-btn:not(.disabled) {
  border-color: rgba(255, 100, 50, 0.6);
  background: linear-gradient(135deg, rgba(255, 100, 50, 0.3), rgba(255, 50, 0, 0.1));
}

.fire-btn:hover:not(.disabled) {
  box-shadow: 0 5px 20px rgba(255, 100, 50, 0.4);
}

.food-btn:not(.disabled) {
  border-color: rgba(50, 200, 100, 0.6);
  background: linear-gradient(135deg, rgba(50, 200, 100, 0.3), rgba(0, 150, 50, 0.1));
}

.food-btn:hover:not(.disabled) {
  box-shadow: 0 5px 20px rgba(50, 200, 100, 0.4);
}

.prep-btn:not(.disabled) {
  border-color: rgba(100, 150, 220, 0.6);
  background: linear-gradient(135deg, rgba(80, 120, 180, 0.35), rgba(50, 80, 140, 0.15));
}

.prep-btn:hover:not(.disabled) {
  box-shadow: 0 5px 20px rgba(100, 150, 220, 0.4);
}

.fuel-prep-btn:not(.disabled) {
  border-color: rgba(255, 140, 50, 0.6);
  background: linear-gradient(135deg, rgba(255, 140, 50, 0.3), rgba(200, 80, 0, 0.1));
}

.clothes-prep-btn:not(.disabled) {
  border-color: rgba(80, 200, 140, 0.6);
  background: linear-gradient(135deg, rgba(80, 200, 140, 0.3), rgba(40, 140, 90, 0.1));
}

.btn-icon {
  font-size: 28px;
}

.btn-text {
  font-size: 14px;
  font-weight: bold;
}

.btn-cost {
  font-size: 11px;
  color: rgba(255, 150, 150, 0.9);
}

.btn-hint {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.6);
}

.btn-effect {
  font-size: 10px;
  color: rgba(150, 220, 255, 0.9);
  font-weight: bold;
}
</style>
