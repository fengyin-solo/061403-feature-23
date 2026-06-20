import { ref, computed, onMounted, onUnmounted } from 'vue'

export function useGame() {
  const temperature = ref(80)
  const heat = ref(50)
  const wood = ref(10)
  const food = ref(5)
  const hide = ref(0)
  const tools = ref(0)
  const isDay = ref(true)
  const dayCount = ref(1)
  const isBlizzard = ref(false)
  const gameOver = ref(false)
  const gameOverReason = ref('')
  const actionLog = ref([])

  const weatherForecast = ref('clear')
  const shelterLevel = ref(0)
  const extraFuel = ref(0)
  const warmClothes = ref(0)
  const preparationUsed = ref(false)

  const DAY_DURATION = 30000
  const NIGHT_DURATION = 20000
  const HEAT_CONSUMPTION_RATE = 2
  const BLIZZARD_CHANCE = 0.15
  const WEATHER_TYPES = ['clear', 'cloudy', 'blizzard']

  let dayNightTimer = null
  let nightConsumptionTimer = null
  let autoSaveTimer = null

  const isNight = computed(() => !isDay.value)
  const isDanger = computed(() => temperature.value < 30)
  const canMakeFire = computed(() => wood.value >= 3)
  const canHunt = computed(() => tools.value > 0)
  const huntSuccessRate = computed(() => 0.3 + tools.value * 0.15)
  const canReinforceShelter = computed(() => wood.value >= 3 && hide.value >= 2)
  const canStockpileFuel = computed(() => wood.value >= 5)
  const canSewClothes = computed(() => hide.value >= 3 && tools.value > 0)
  const forecastAccuracy = computed(() => Math.min(0.95, 0.5 + tools.value * 0.15))
  const preparationLevel = computed(() => shelterLevel.value + extraFuel.value + warmClothes.value)
  const consumptionReduction = computed(() => {
    let reduction = 0
    reduction += shelterLevel.value * 0.1
    reduction += extraFuel.value * 0.15
    reduction += warmClothes.value * 0.12
    return Math.min(0.6, reduction)
  })

  function addLog(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString()
    actionLog.value.unshift({ message, type, timestamp })
    if (actionLog.value.length > 20) {
      actionLog.value.pop()
    }
  }

  function checkGameOver() {
    if (temperature.value <= 20) {
      gameOver.value = true
      gameOverReason.value = '体温过低，你在严寒中失去了意识...'
      stopTimers()
      addLog('游戏结束：体温过低！', 'danger')
    }
    if (temperature.value >= 100) {
      temperature.value = 100
    }
  }

  function consumeHeat() {
    if (gameOver.value) return
    
    let multiplier = isBlizzard.value ? 2 : 1
    if (isBlizzard.value) {
      multiplier = Math.max(1, multiplier * (1 - consumptionReduction.value))
    } else {
      multiplier = multiplier * (1 - consumptionReduction.value * 0.5)
    }
    const consumption = HEAT_CONSUMPTION_RATE * multiplier
    
    if (heat.value >= consumption) {
      heat.value -= consumption
      if (temperature.value < 80) {
        temperature.value = Math.min(80, temperature.value + 1)
      }
    } else {
      heat.value = 0
      temperature.value = Math.max(0, temperature.value - consumption)
      addLog('热量不足！体温正在下降...', 'warning')
    }
    
    checkGameOver()
  }

  function generateForecast() {
    const actualWeather = Math.random() < BLIZZARD_CHANCE ? 'blizzard' : (Math.random() < 0.4 ? 'cloudy' : 'clear')
    
    if (Math.random() < forecastAccuracy.value) {
      weatherForecast.value = actualWeather
    } else {
      const others = WEATHER_TYPES.filter(w => w !== actualWeather)
      weatherForecast.value = others[Math.floor(Math.random() * others.length)]
    }
    
    const forecastText = {
      clear: '☀️ 天气预报：今夜晴朗',
      cloudy: '⛅ 天气预报：今夜多云',
      blizzard: '❄️ 天气预报：今夜有暴风雪警报！'
    }
    addLog(forecastText[weatherForecast.value], 'info')
  }

  function reinforceShelter() {
    if (gameOver.value || isNight.value) return
    if (wood.value < 3 || hide.value < 2) {
      addLog('材料不足：加固营地需要 3 木头和 2 兽皮', 'warning')
      return
    }
    
    wood.value -= 3
    hide.value -= 2
    shelterLevel.value = Math.min(3, shelterLevel.value + 1)
    temperature.value = Math.max(0, temperature.value - 4)
    
    addLog(`🏕️ 加固营地：防御等级 ${shelterLevel.value}/3，暴风雪消耗降低 ${shelterLevel.value * 10}%`, 'success')
    checkGameOver()
  }

  function stockpileFuel() {
    if (gameOver.value || isNight.value) return
    if (wood.value < 5) {
      addLog('木头不足：储备燃料需要 5 木头', 'warning')
      return
    }
    
    wood.value -= 5
    extraFuel.value = Math.min(3, extraFuel.value + 1)
    temperature.value = Math.max(0, temperature.value - 3)
    
    addLog(`🔥 储备燃料：储备等级 ${extraFuel.value}/3，暴风雪消耗降低 ${extraFuel.value * 15}%`, 'success')
    checkGameOver()
  }

  function sewWarmClothes() {
    if (gameOver.value || isNight.value) return
    if (hide.value < 3 || tools.value < 1) {
      addLog('材料不足：缝制保暖衣物需要 3 兽皮和 1 工具', 'warning')
      return
    }
    
    hide.value -= 3
    warmClothes.value = Math.min(3, warmClothes.value + 1)
    temperature.value = Math.max(0, temperature.value - 5)
    
    addLog(`🧥 缝制保暖衣物：衣物等级 ${warmClothes.value}/3，暴风雪消耗降低 ${warmClothes.value * 12}%`, 'success')
    checkGameOver()
  }

  function startNightCycle() {
    addLog(`夜幕降临，第 ${dayCount.value} 天结束`, 'info')
    nightConsumptionTimer = setInterval(() => {
      consumeHeat()
    }, 1000)
    
    if (weatherForecast.value === 'blizzard' || Math.random() < BLIZZARD_CHANCE) {
      triggerBlizzard()
    }
  }

  function startDayCycle() {
    dayCount.value++
    addLog(`天亮了，第 ${dayCount.value} 天开始`, 'success')
    isBlizzard.value = false
    preparationUsed.value = false
    
    if (extraFuel.value > 0) {
      const bonusHeat = extraFuel.value * 15
      heat.value = Math.min(100, heat.value + bonusHeat)
      addLog(`🔥 储备燃料释放，获得 ${bonusHeat} 热量`, 'info')
      extraFuel.value = Math.max(0, extraFuel.value - 1)
    }
    
    if (nightConsumptionTimer) {
      clearInterval(nightConsumptionTimer)
      nightConsumptionTimer = null
    }
    
    generateForecast()
  }

  function toggleDayNight() {
    isDay.value = !isDay.value
    if (isDay.value) {
      startDayCycle()
    } else {
      startNightCycle()
    }
  }

  function triggerBlizzard() {
    isBlizzard.value = true
    if (preparationLevel.value > 0) {
      const reducedConsumption = Math.round(consumptionReduction.value * 100)
      addLog(`⚠️ 暴风雪来袭！消耗降低 ${reducedConsumption}%（准备等级 ${preparationLevel.value}）`, 'warning')
    } else {
      addLog('⚠️ 暴风雪来袭！所有消耗加倍！未做任何准备！', 'danger')
    }
    
    if (warmClothes.value > 0 && Math.random() < warmClothes.value * 0.2) {
      const bonusTemp = warmClothes.value * 5
      temperature.value = Math.min(100, temperature.value + bonusTemp)
      addLog(`🧥 保暖衣物生效，体温恢复 ${bonusTemp}`, 'success')
    }
    
    if (shelterLevel.value > 0 && Math.random() < shelterLevel.value * 0.15) {
      addLog('🏕️ 坚固的营地抵御了部分暴风雪冲击！', 'success')
    }
  }

  function chopWood() {
    if (gameOver.value || isNight.value) return
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 5 * multiplier
    
    temperature.value = Math.max(0, temperature.value - tempCost)
    const woodGained = Math.floor(Math.random() * 3) + 2
    wood.value += woodGained
    
    addLog(`砍柴：获得 ${woodGained} 木头，消耗 ${tempCost} 体温`, 'action')
    
    if (Math.random() < BLIZZARD_CHANCE * 0.5) {
      triggerBlizzard()
    }
    
    checkGameOver()
  }

  function hunt() {
    if (gameOver.value || isNight.value) return
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 8 * multiplier
    
    temperature.value = Math.max(0, temperature.value - tempCost)
    
    if (Math.random() < huntSuccessRate.value) {
      const foodGained = Math.floor(Math.random() * 3) + 2
      const hideGained = Math.floor(Math.random() * 2) + 1
      food.value += foodGained
      hide.value += hideGained
      addLog(`狩猎成功：获得 ${foodGained} 食物，${hideGained} 兽皮，消耗 ${tempCost} 体温`, 'success')
    } else {
      addLog(`狩猎失败：消耗 ${tempCost} 体温，空手而归`, 'warning')
    }
    
    if (Math.random() < BLIZZARD_CHANCE * 0.5) {
      triggerBlizzard()
    }
    
    checkGameOver()
  }

  function makeTools() {
    if (gameOver.value || isNight.value) return
    if (wood.value < 2 || hide.value < 1) {
      addLog('材料不足：需要 2 木头和 1 兽皮', 'warning')
      return
    }
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 6 * multiplier
    
    wood.value -= 2
    hide.value -= 1
    tools.value += 1
    temperature.value = Math.max(0, temperature.value - tempCost)
    
    addLog(`制作工具：获得 1 工具，消耗 ${tempCost} 体温`, 'success')
    checkGameOver()
  }

  function makeFire() {
    if (gameOver.value || !canMakeFire.value) {
      addLog('木头不足：生火需要 3 木头', 'warning')
      return
    }
    
    wood.value -= 3
    const heatGained = Math.floor(Math.random() * 20) + 25
    heat.value = Math.min(100, heat.value + heatGained)
    temperature.value = Math.min(100, temperature.value + 10)
    
    addLog(`生火：获得 ${heatGained} 热量，体温上升 10`, 'success')
  }

  function eatFood() {
    if (gameOver.value || food.value < 1) {
      addLog('没有食物了！', 'warning')
      return
    }
    
    food.value -= 1
    const tempGained = Math.floor(Math.random() * 10) + 5
    temperature.value = Math.min(100, temperature.value + tempGained)
    
    addLog(`进食：体温恢复 ${tempGained}`, 'success')
  }

  function startTimers() {
    dayNightTimer = setInterval(() => {
      toggleDayNight()
    }, isDay.value ? DAY_DURATION : NIGHT_DURATION)
    
    autoSaveTimer = setInterval(() => {
      saveGame('auto')
    }, 10000)
  }

  function stopTimers() {
    if (dayNightTimer) {
      clearInterval(dayNightTimer)
      dayNightTimer = null
    }
    if (nightConsumptionTimer) {
      clearInterval(nightConsumptionTimer)
      nightConsumptionTimer = null
    }
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer)
      autoSaveTimer = null
    }
  }

  function saveGame(slot = 'manual') {
    const gameState = {
      temperature: temperature.value,
      heat: heat.value,
      wood: wood.value,
      food: food.value,
      hide: hide.value,
      tools: tools.value,
      isDay: isDay.value,
      dayCount: dayCount.value,
      isBlizzard: isBlizzard.value,
      weatherForecast: weatherForecast.value,
      shelterLevel: shelterLevel.value,
      extraFuel: extraFuel.value,
      warmClothes: warmClothes.value,
      savedAt: Date.now()
    }
    localStorage.setItem(`snowSurvival_${slot}`, JSON.stringify(gameState))
    addLog(`游戏已保存到存档位：${slot === 'auto' ? '自动存档' : slot}`, 'info')
  }

  function loadGame(slot = 'auto') {
    const saved = localStorage.getItem(`snowSurvival_${slot}`)
    if (!saved) {
      addLog('没有找到存档', 'warning')
      return false
    }
    
    try {
      const gameState = JSON.parse(saved)
      temperature.value = gameState.temperature
      heat.value = gameState.heat
      wood.value = gameState.wood
      food.value = gameState.food
      hide.value = gameState.hide
      tools.value = gameState.tools
      isDay.value = gameState.isDay
      dayCount.value = gameState.dayCount
      isBlizzard.value = gameState.isBlizzard
      weatherForecast.value = gameState.weatherForecast || 'clear'
      shelterLevel.value = gameState.shelterLevel || 0
      extraFuel.value = gameState.extraFuel || 0
      warmClothes.value = gameState.warmClothes || 0
      gameOver.value = false
      gameOverReason.value = ''
      actionLog.value = []
      
      stopTimers()
      startTimers()
      
      if (!isDay.value) {
        startNightCycle()
      }
      
      addLog(`成功加载存档：${slot === 'auto' ? '自动存档' : slot}`, 'success')
      return true
    } catch (e) {
      addLog('存档损坏，无法加载', 'danger')
      return false
    }
  }

  function getSaveSlots() {
    const slots = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key.startsWith('snowSurvival_')) {
        const slotName = key.replace('snowSurvival_', '')
        try {
          const data = JSON.parse(localStorage.getItem(key))
          slots.push({
            name: slotName,
            dayCount: data.dayCount,
            savedAt: data.savedAt
          })
        } catch (e) {}
      }
    }
    return slots
  }

  function deleteSave(slot) {
    localStorage.removeItem(`snowSurvival_${slot}`)
    addLog(`已删除存档：${slot}`, 'info')
  }

  function restartGame() {
    temperature.value = 80
    heat.value = 50
    wood.value = 10
    food.value = 5
    hide.value = 0
    tools.value = 0
    isDay.value = true
    dayCount.value = 1
    isBlizzard.value = false
    weatherForecast.value = 'clear'
    shelterLevel.value = 0
    extraFuel.value = 0
    warmClothes.value = 0
    preparationUsed.value = false
    gameOver.value = false
    gameOverReason.value = ''
    actionLog.value = []
    
    stopTimers()
    startTimers()
    
    addLog('新游戏开始！祝你好运！', 'success')
    generateForecast()
  }

  onMounted(() => {
    startTimers()
    addLog('欢迎来到雪地生存！白天收集资源，夜晚保持温暖。', 'info')
    generateForecast()
  })

  onUnmounted(() => {
    stopTimers()
  })

  return {
    temperature,
    heat,
    wood,
    food,
    hide,
    tools,
    isDay,
    isNight,
    dayCount,
    isBlizzard,
    gameOver,
    gameOverReason,
    actionLog,
    isDanger,
    canMakeFire,
    canHunt,
    huntSuccessRate,
    weatherForecast,
    shelterLevel,
    extraFuel,
    warmClothes,
    preparationLevel,
    consumptionReduction,
    forecastAccuracy,
    canReinforceShelter,
    canStockpileFuel,
    canSewClothes,
    chopWood,
    hunt,
    makeTools,
    makeFire,
    eatFood,
    reinforceShelter,
    stockpileFuel,
    sewWarmClothes,
    saveGame,
    loadGame,
    getSaveSlots,
    deleteSave,
    restartGame
  }
}
