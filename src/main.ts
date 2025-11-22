import "./style.css";
import { GameLoop } from "./core/GameLoop";
import { Input } from "./core/Input";
import { Vector2 } from "./core/Vector2";
import { Player } from "./entities/Player";
import { Enemy, EnemyType } from "./entities/Enemy";
import { Boss, BossType } from "./entities/Boss";
import { Projectile } from "./entities/Projectile";
import { Pickup, PickupType } from "./entities/Pickup";
import { EnemyProjectile } from "./entities/EnemyProjectile";
import { Spawner } from "./systems/Spawner";
import { Collision } from "./systems/Collision";
import { UpgradeSystem, type Upgrade } from "./systems/UpgradeSystem";
import { GameUI } from "./ui/GameUI";
import { Progression } from "./state/Progression";
import { Assets } from "./core/Assets";
import { GameConfig, MathHelpers } from "./core/GameConfig";
import { ParticleSystem } from "./core/ParticleSystem";
import { ScreenShake } from "./core/ScreenShake";
import { AudioManager } from "./core/AudioManager";
import { AbilitySystem } from "./core/AbilitySystem";
import { Boundary } from "./core/Boundary";
import { CombatHelpers } from "./core/CombatHelpers";
import { GameLoopHelpers } from "./core/GameLoopHelpers";

// Phase 3 Imports
import { CharacterSelect } from "./ui/CharacterSelect";
import { createCharacter, Character } from "./entities/Character";
import { AchievementSystem } from "./systems/AchievementSystem";
import { AchievementNotification } from "./ui/AchievementNotification";
import { DamageNumbersSystem, ComboCounter } from "./ui/DamageNumbers";
import { MiniMap } from "./ui/MiniMap";
import { SkillTree } from "./state/SkillTree";
import { SkillTreeUI } from "./ui/SkillTreeUI";
import { DailyChallengesSystem } from "./systems/DailyChallenges";
import { TutorialSystem } from "./systems/TutorialSystem";
import { SceneTransition } from "./ui/SceneTransition";
import { ShortcutsPanel } from "./ui/ShortcutsPanel";
import { GameOverUI } from "./ui/GameOverUI";
import { SettingsUI } from "./ui/SettingsUI";
import { OnboardingChecklist } from "./systems/OnboardingChecklist";

const canvas = document.createElement("canvas");
document.querySelector("#app")!.appendChild(canvas);
const ctx = canvas.getContext("2d")!;
ctx.imageSmoothingEnabled = false;

const input = new Input();
const progression = new Progression();
const particleSystem = ParticleSystem.getInstance();
const screenShake = ScreenShake.getInstance();
const audioManager = AudioManager.getInstance();
const boundary = Boundary.getInstance();
const sceneTransition = SceneTransition.getInstance();
let abilitySystem: AbilitySystem;

let player: Player;
let enemies: Enemy[] = [];
let boss: Boss | null = null;
let projectiles: Projectile[] = [];
let enemyProjectiles: EnemyProjectile[] = [];
let pickups: Pickup[] = [];
let spawner: Spawner;
const upgradeSystem = new UpgradeSystem();

// Phase 3 Systems
let selectedCharacter: string = 'soldier';
let playerCharacter: Character | null = null;
let achievementSystem: AchievementSystem;
let achievementNotif: AchievementNotification;
let damageNumbers: DamageNumbersSystem;
let comboCounter: ComboCounter;
let miniMap: MiniMap;
let skillTree: SkillTree;
let skillTreeUI: SkillTreeUI;
let dailyChallenges: DailyChallengesSystem;
let tutorialSystem: TutorialSystem;
let onboardingChecklist: OnboardingChecklist;
let challengeMode: boolean = false;
let waveTookDamage: boolean = false;
let cachedChallengeEffects: { playerHealth: number; playerDamage: number; playerSpeed: number; gameSpeed: number } | null = null;
let activeTimeouts: number[] = []; // Track active timeouts for cleanup

let bgPattern: CanvasPattern | null = null;
bgPattern = ctx.createPattern(Assets.sand(), 'repeat');

let runGold = 0;
let isPaused = true; 
let isGameRunning = false;

// Wave System
let waveTime = GameConfig.WAVES.DEFAULT_TIME;
let waveNumber = 1;
let isWaveActive = false;
let totalRunTime = 0; // Tracks total time for difficulty scaling

// Screen flash effects
let screenFlashIntensity = 0;
let screenFlashColor = "#fff";

function triggerScreenFlash(color: string, intensity: number = 0.3) {
  screenFlashColor = color;
  screenFlashIntensity = intensity;
}

// Ambient background particles
interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

const ambientParticles: AmbientParticle[] = [];

function initAmbientParticles() {
  for (let i = 0; i < GameConfig.VISUAL.AMBIENT_PARTICLE_COUNT; i++) {
    ambientParticles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 20,
      vy: (Math.random() - 0.5) * 20,
      size: 1 + Math.random() * 2,
      alpha: 0.1 + Math.random() * 0.2
    });
  }
}

function updateAmbientParticles(dt: number) {
  for (const particle of ambientParticles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    
    // Wrap around screen
    if (particle.x < 0) particle.x = canvas.width;
    if (particle.x > canvas.width) particle.x = 0;
    if (particle.y < 0) particle.y = canvas.height;
    if (particle.y > canvas.height) particle.y = 0;
    
    // Pulsing alpha
    particle.alpha = 0.1 + Math.sin(Date.now() * 0.001 + particle.x) * 0.1;
  }
}

function drawAmbientParticles(ctx: CanvasRenderingContext2D) {
  ctx.save();
  for (const particle of ambientParticles) {
    ctx.fillStyle = `rgba(200, 200, 200, ${particle.alpha})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Shortcuts Panel (global)
let shortcutsPanel: ShortcutsPanel;

// Initialize all Phase 3 systems
function initializeSystems() {
  // Shortcuts Panel
  shortcutsPanel = new ShortcutsPanel();
  
  // Achievement System
  achievementSystem = new AchievementSystem();
  achievementNotif = new AchievementNotification();
  
  achievementSystem.onAchievementUnlocked((achievement) => {
    achievementNotif.show(achievement);
    audioManager.playSound('achievement_unlock');
  });

  // Skill Tree
  skillTree = new SkillTree();
  skillTreeUI = new SkillTreeUI(skillTree);
  
  skillTreeUI.onClose(async () => {
    // Speichere Gold zurück in Progression
    progression.stats.gold = skillTreeUI['currentGold'];
    progression.save();
    
    // Return to menu with transition
    await sceneTransition.quickFade(() => {
      audioManager.playMenuMusic();
      ui.showMenu();
    });
  });

  // Daily Challenges
  dailyChallenges = new DailyChallengesSystem();

  // Tutorial
  tutorialSystem = new TutorialSystem();
  
  tutorialSystem.onComplete((stepId) => {
    console.log('Tutorial step completed:', stepId);
  });
  
  // Onboarding Checklist
  onboardingChecklist = new OnboardingChecklist();
  
  // Set checklist in UI
  ui.setOnboardingChecklist(onboardingChecklist);
  
  tutorialSystem.onSkip(() => {
    console.log('Tutorial skipped');
  });
  
  // Tutorial Pause-Event (use named function for cleanup)
  const tutorialPauseHandler = (e: any) => {
    if (isGameRunning && !isPaused) {
      isPaused = e.detail;
    }
  };
  window.addEventListener('tutorial_pause', tutorialPauseHandler);
}

async function showCharacterSelection() {
  // Transition from main menu to character selection
  await sceneTransition.loadingTransition('Charaktere werden geladen', () => {
    // Hide main menu during transition halfway point
    const mainMenu = document.getElementById('main-menu');
    if (mainMenu) {
      mainMenu.style.display = 'none';
      mainMenu.style.visibility = 'hidden';
      mainMenu.style.pointerEvents = 'none';
    }
  }, 1.5);
  
  // Create character select AFTER transition is complete
  const charSelect = new CharacterSelect();
  
  charSelect.onSelect(async (characterType) => {
    selectedCharacter = characterType;
    
    // Update checklist - character selected
    onboardingChecklist.complete('character_selected');
    updateOnboardingChecklist();
    
    // Set challenge mode to false (no daily challenge prompt)
    challengeMode = false;
    cachedChallengeEffects = null;
    
    // Quick transition to game start
    await sceneTransition.quickFade(() => {
      charSelect.destroy();
      // Reset and start game directly without challenge selection
      resetGame();
    });
  });
}

async function showChallengeSelection() {
  const challenge = dailyChallenges.getCurrentChallenge();
  
  if (challenge && !challenge.completed) {
    // For now, use simple confirm dialog
    const acceptChallenge = confirm(
      `🏆 Tägliche Herausforderung: ${challenge.name}\n` +
      `📊 Erreiche Wave ${challenge.targetWave}\n` +
      `⚡ Modifier: ${challenge.modifiers.length}\n` +
      `💰 Belohnung: ${challenge.rewards[0]?.amount || 0} Gold\n\n` +
      `Möchtest du teilnehmen?`
    );
    
    challengeMode = acceptChallenge;
  }
  
  // Reset cached challenge effects
  cachedChallengeEffects = null;
  
  // Brief loading transition before game starts
  await sceneTransition.loadingTransition('Spiel wird vorbereitet', () => {
    resetGame();
  }, 1.0);
}

function applySkillTreeBonuses(character: Character) {
  const bonuses = skillTree.getAllStatBonuses();
  
  bonuses.forEach((bonus, stat) => {
    switch (stat) {
      case 'damage':
        character.statMultipliers.damage = (character.statMultipliers.damage || 1) * (1 + bonus);
        break;
      case 'health':
        character.statMultipliers.health = (character.statMultipliers.health || 1) * (1 + bonus);
        break;
      case 'moveSpeed':
        character.statMultipliers.moveSpeed = (character.statMultipliers.moveSpeed || 1) * (1 + bonus);
        break;
      case 'fireRate':
        character.statMultipliers.fireRate = (character.statMultipliers.fireRate || 1) * (1 + bonus);
        break;
      case 'critChance':
        character.statMultipliers.critChance = (character.statMultipliers.critChance || 1) * (1 + bonus);
        break;
      case 'critDamage':
        character.statMultipliers.critDamage = (character.statMultipliers.critDamage || 1) * (1 + bonus);
        break;
    }
  });
}

function applyChallengeModifiers(character: Character) {
  if (!challengeMode) return;
  
  // Cache challenge effects since they don't change during the run
  if (!cachedChallengeEffects) {
    cachedChallengeEffects = dailyChallenges.getCombinedEffects();
  }
  const effects = cachedChallengeEffects;
  
  if (effects.playerHealth !== 1) {
    character.statMultipliers.health = (character.statMultipliers.health || 1) * effects.playerHealth;
  }
  if (effects.playerDamage !== 1) {
    character.statMultipliers.damage = (character.statMultipliers.damage || 1) * effects.playerDamage;
  }
  if (effects.playerSpeed !== 1) {
    character.statMultipliers.moveSpeed = (character.statMultipliers.moveSpeed || 1) * effects.playerSpeed;
  }
}

function resetGame() {
    // Clear any active timeouts from previous run
    for (const timeoutId of activeTimeouts) {
      clearTimeout(timeoutId);
    }
    activeTimeouts = [];
    
    // Initialize ambient particles
    initAmbientParticles();
    
    // Create character with selected type
    const startPos = new Vector2(canvas.width / 2, canvas.height / 2);
    playerCharacter = createCharacter(selectedCharacter, startPos);
    
    // Apply skill tree bonuses
    applySkillTreeBonuses(playerCharacter);
    
    // Apply challenge modifiers
    applyChallengeModifiers(playerCharacter);
    
    // Create player from character
    player = new Player(new Vector2(canvas.width / 2, canvas.height / 2), input, progression);
    
    // Set stats based on character
    player.maxHp = playerCharacter.getMaxHealth();
    player.hp = player.maxHp;
    
    // Calculate multipliers based on character stats and progression base stats
    const basePlayerDamage = progression.getStartDamage();
    const basePlayerSpeed = progression.getMovementSpeed();
    player.damageMultiplier = playerCharacter.getDamage() / basePlayerDamage;
    player.speedMultiplier = playerCharacter.getMoveSpeed() / basePlayerSpeed;
    
    // Initialize ability system
    abilitySystem = new AbilitySystem();
    
    // Reset upgrade system
    upgradeSystem.reset();
    
    enemies = [];
    boss = null;
    projectiles = [];
    enemyProjectiles = [];
    pickups = [];
    spawner = new Spawner(canvas.width, canvas.height);
    runGold = 0;
    totalRunTime = 0;
    isGameRunning = true;
    isPaused = false;
    waveTookDamage = false;
    
    // Initialize UI systems
    damageNumbers = new DamageNumbersSystem();
    comboCounter = new ComboCounter();
    miniMap = new MiniMap(canvas.width, canvas.height, canvas.width, canvas.height);
    
    // Start tutorial (only first time)
    if (!localStorage.getItem('tutorial_completed')) {
      tutorialSystem.start();
      tutorialSystem.trigger('first_enemy');
    }
    
    // Start gameplay music
    audioManager.playGameplayMusic();
    
    // Wave Reset
    waveNumber = 1;
    startWave();
}

function startWave() {
    isWaveActive = true;
    waveTime = GameConfig.WAVES.DEFAULT_TIME;
    waveTookDamage = false;
    enemies = [];
    enemyProjectiles = [];
    projectiles = [];
    boss = null;
    
    // Heal player at start of wave
    player.heal(player.maxHp);
    
    // Spawn boss on specific waves
    if (waveNumber % GameConfig.WAVES.BOSS_SPAWN_INTERVAL === 0) {
        const bossTypes = [BossType.DEVOURER, BossType.PHANTOM_QUEEN, BossType.MECHANICAL_GUARDIAN];
        const bossIndex = Math.floor((waveNumber / 5 - 1) % 3);
        const bossType = bossTypes[bossIndex];
        
        boss = new Boss(
            new Vector2(canvas.width / 2, canvas.height / 2),
            bossType,
            player,
            waveNumber
        );
        
        // Boss wave has extended time
        waveTime = GameConfig.WAVES.BOSS_TIME;
        
        // Boss spawn effect with screen flash
        triggerScreenFlash("#ff3232", 0.5);
        screenShake.largeShake();
        
        // Tutorial for first boss
        if (waveNumber === 5 && !tutorialSystem.isStepCompleted('boss_warning')) {
          tutorialSystem.showStep('boss_warning');
        }
    }
    
    isPaused = false;
}

function endWave() {
    isWaveActive = false;
    isPaused = true;
    
    // Achievement tracking
    if (!waveTookDamage) {
      achievementSystem.incrementStat('perfectWaves', 1);
    }
    
    achievementSystem.updateStats({
      highestWave: Math.max(achievementSystem.getStats().highestWave, waveNumber)
    });
    
    // Tutorial
    tutorialSystem.trigger('wave_complete');
    
    // Update checklist - wave 1 survived
    if (waveNumber === 1) {
      onboardingChecklist.complete('wave_1');
    }
    
    // Clear enemies
    enemies = [];
    enemyProjectiles = [];
    projectiles = [];
    
    // Show upgrade selection after each wave
    audioManager.playLevelUp();
    particleSystem.emit("levelUp", player.position);
    const options = upgradeSystem.getOptions(3, player);
    
    // Use the proper UI method with custom callback
    ui.showUpgradesWithCallback(options, (upgrade: Upgrade) => {
        upgradeSystem.applyUpgrade(upgrade.id, player);
        tutorialSystem.trigger('level_up');
        
        // Show Wave Complete Screen after upgrade
        ui.showWaveComplete(waveNumber, () => {
            waveNumber++;
            startWave();
        });
    });
}

// UI Setup
const ui = new GameUI(
    progression,
    async (upgrade: Upgrade) => {
        upgradeSystem.applyUpgrade(upgrade.id, player);
        tutorialSystem.trigger('level_up');
        
        // Show countdown before resuming
        await ui.showCountdown();
        isPaused = false;
    },
    async () => {
        console.log("Starting game...");
        await showCharacterSelection();
    }
);

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.imageSmoothingEnabled = false;
  if (spawner) spawner.resize(canvas.width, canvas.height);
  
  // Update boundary system
  boundary.updateBounds(canvas.width, canvas.height, 30);
}
window.addEventListener("resize", resize);
resize();

const loop = new GameLoop((dt) => {
  // --- Update (only when not paused and game running) ---
  if (!isPaused && isGameRunning) {
  
  // Time Tracking
  totalRunTime += dt;
  
  // Update UI systems
  if (damageNumbers) damageNumbers.update(dt);
  if (comboCounter) comboCounter.update(dt);
  
  // Update screen flash effect
  if (screenFlashIntensity > 0) {
    screenFlashIntensity = Math.max(0, screenFlashIntensity - dt * 2);
  }
  
  // Update ambient particles
  updateAmbientParticles(dt);
  
  // Calculate Difficulty
  const difficultyMultiplier = MathHelpers.getDifficultyMultiplier(totalRunTime);
  
  // Apply time warp effect (and challenge modifiers) - cache effects for performance
  let timeScale = player.timeWarpActive ? GameConfig.COMBAT.TIME_WARP_SLOWDOWN : 1.0;
  if (challengeMode && cachedChallengeEffects) {
    timeScale *= cachedChallengeEffects.gameSpeed || 1;
  }
  const enemyDt = dt * timeScale;

  // Wave Timer
  if (isWaveActive) {
      waveTime -= dt;
      if (waveTime <= 0) {
          endWave();
          return; // Stop update loop for this frame
      }
  }
  
  // Handle ability inputs
  if (abilitySystem) {
    // Check for ability key presses
    const abilities = abilitySystem.getAbilities();
    for (const ability of abilities) {
      if (input.wasKeyJustPressed(ability.key)) {
        abilitySystem.use(ability.id, player);
      }
    }
    
    // Update ability system
    abilitySystem.update(dt, player);
  }
  
  // Handle weapon switching (number keys)
  if (input.wasKeyJustPressed("1")) player.weaponSystem.switchWeapon("pistol");
  if (input.wasKeyJustPressed("2")) player.weaponSystem.switchWeapon("shotgun");
  if (input.wasKeyJustPressed("3")) player.weaponSystem.switchWeapon("machinegun");
  if (input.wasKeyJustPressed("4")) player.weaponSystem.switchWeapon("laser");
  if (input.wasKeyJustPressed("5")) player.weaponSystem.switchWeapon("rocketlauncher");
  
  // Clear just pressed keys
  input.clearJustPressed();
  
  // Player & Shooting
  // Include boss in targeting if active
  const targetsForPlayer = boss ? [...enemies, boss as any] : enemies;
  const newProjectiles = player.update(dt, targetsForPlayer);
  projectiles.push(...newProjectiles);
  
  // Process orbital strikes
  if (player.orbitalStrikes.length > 0) {
    for (const strike of player.orbitalStrikes) {
      // Damage enemies in area
      for (const enemy of enemies) {
        if (enemy.position.distanceTo(strike.position) <= strike.radius) {
          enemy.takeDamage(strike.damage);
        }
      }
      // Damage boss
      if (boss && boss.position.distanceTo(strike.position) <= strike.radius) {
        boss.takeDamage(strike.damage);
      }
    }
    player.orbitalStrikes = [];
  }
  
  // Spawner (don't spawn regular enemies during boss fight)
  if (!boss) {
      spawner.update(enemyDt, player, enemies, difficultyMultiplier); // Spawner affected by time warp
  }
  
  // Update enemies (extracted to helper)
  GameLoopHelpers.updateEnemies(
    enemies, player, dt, enemyDt, enemyProjectiles,
    difficultyMultiplier, particleSystem, audioManager
  );
  
  // Handle enemy collisions and death
  for (const enemy of enemies) {
      // Player vs Enemy Collision
      if (Collision.check(player, enemy)) {
          CombatHelpers.handlePlayerEnemyCollision(
            player, enemy, dt, enemyDt, 
            GameConfig.COMBAT.PLAYER_PUSH_FORCE, screenShake
          );
      }

      if (enemy.markedForDeletion) {
          // Check for first kill
          if (achievementSystem.getStats().totalKills === 1) {
            tutorialSystem.trigger('first_kill');
          }
          
          // Handle enemy death (extracted to helper)
          GameLoopHelpers.handleEnemyDeath(
            enemy, pickups, comboCounter, achievementSystem,
            particleSystem, audioManager, player, enemies
          );
          
          // Add screen shake for bomber
          if (enemy.type === EnemyType.BOMBER) {
            screenShake.mediumShake();
          }
      }
  }
  
  // Clean up deleted enemies using filter (more efficient than splice in loop)
  enemies = enemies.filter(e => !e.markedForDeletion);
  
  // Boss Update (extracted to helper)
  if (boss) {
      GameLoopHelpers.updateBoss(
        boss, enemyDt, enemyProjectiles, enemies, player,
        difficultyMultiplier, particleSystem, audioManager
      );
      
      // Boss collision with player
      if (Collision.check(player, boss)) {
          CombatHelpers.handlePlayerEnemyCollision(
            player, boss, dt, enemyDt,
            GameConfig.COMBAT.BOSS_PUSH_FORCE, screenShake
          );
      }
      
      // Boss death
      if (boss.markedForDeletion) {
          // Epic death effect (track timeouts for cleanup)
          const bossDeathTimeouts = CombatHelpers.triggerBossDeathSequence(boss, particleSystem, screenShake, audioManager);
          activeTimeouts.push(...bossDeathTimeouts);
          
          // Handle boss death (extracted to helper)
          GameLoopHelpers.handleBossDeath(
            boss, pickups, comboCounter, achievementSystem, waveNumber
          );
          
          boss = null;
      }
  }
  
  // Projectiles
  for (const p of projectiles) {
      p.update(dt);
      
      for (const enemy of enemies) {
          if (Collision.check(p, enemy) && !p.hitEnemies.has(enemy.id)) {
              // Handle projectile hit with all effects
              CombatHelpers.handleProjectileHit(
                p, enemy, playerCharacter, damageNumbers, 
                particleSystem, screenShake, audioManager, achievementSystem
              );

              
              // Lifesteal
              if (Math.random() < player.lifestealChance) {
                  player.heal(1);
              }
              
              // Blood Frenzy synergy
              if (player.hasBloodFrenzy && enemy.hp <= 0) {
                  player.bloodFrenzyStacks++;
                  player.lifestealChance += GameConfig.ABILITIES.BLOOD_FRENZY_LIFESTEAL_BONUS;
                  
                  const timeoutId = window.setTimeout(() => {
                      player.bloodFrenzyStacks--;
                      player.lifestealChance -= GameConfig.ABILITIES.BLOOD_FRENZY_LIFESTEAL_BONUS;
                  }, GameConfig.ABILITIES.BLOOD_FRENZY_DURATION);
                  activeTimeouts.push(timeoutId);
              }
              
              if (p.pierce > 0) {
                  p.pierce--;
              } else {
                  p.markedForDeletion = true;
              }
              
              // Handle explosive projectiles
              if (p.explosive && p.markedForDeletion && p.explosionRadius) {
                  CombatHelpers.handleExplosion(
                    p.position, p.damage, p.explosionRadius,
                    enemies, boss, particleSystem, screenShake, audioManager
                  );
              }
              
              if (p.markedForDeletion) break; 
          }
      }
      
      // Check boss collision
      if (boss && Collision.check(p, boss) && !p.hitEnemies.has(boss.id)) {
          // Handle projectile hit with all effects (boss version adds shockwave for crits)
          const { isCritical } = CombatHelpers.handleProjectileHit(
            p, boss, playerCharacter, damageNumbers,
            particleSystem, screenShake, audioManager, achievementSystem
          );
          
          // Additional boss-specific effect for critical hits
          if (isCritical) {
            particleSystem.emit("shockwave", boss.position);
            screenShake.largeShake();
          }
          
          if (Math.random() < player.lifestealChance) {
              player.heal(1);
          }
          
          if (p.pierce > 0) {
              p.pierce--;
          } else {
              p.markedForDeletion = true;
          }
          
          // Handle explosive projectiles for boss
          if (p.explosive && p.markedForDeletion && p.explosionRadius) {
              CombatHelpers.handleExplosion(
                p.position, p.damage, p.explosionRadius,
                enemies, boss, particleSystem, screenShake, audioManager
              );
          }
      }
  }
  
  // Clean up deleted projectiles using filter
  projectiles = projectiles.filter(p => !p.markedForDeletion);
  
  // Enemy Projectiles
  for (const ep of enemyProjectiles) {
      ep.update(enemyDt); // Enemy projectiles affected by time warp
      
      if (Collision.check(player, ep)) {
          player.takeDamage(ep.damage);
          ep.markedForDeletion = true;
      }
  }
  
  // Clean up deleted enemy projectiles using filter
  enemyProjectiles = enemyProjectiles.filter(ep => !ep.markedForDeletion);
  
  // Pickups
  for (const pickup of pickups) {
      pickup.update(dt, player);
      
      if (Collision.check(player, pickup)) {
          if (pickup.type === PickupType.XP) {
              const leveledUp = player.gainXp(pickup.value);
              if (leveledUp) {
                  // Level up effect with screen flash
                  particleSystem.emit("levelUp", player.position);
                  triggerScreenFlash("#4a9eff", 0.4);
                  audioManager.playLevelUp();
                  isPaused = true;
                  const options = upgradeSystem.getOptions(3, player);
                  ui.showUpgrades(options);
                  
                  // Update checklist - level 3 reached
                  if (player.level >= 3) {
                    onboardingChecklist.complete('level_3');
                  }
              }
              audioManager.playPickup('xp');
          } else {
              runGold += pickup.value;
              achievementSystem.incrementStat('totalGoldEarned', pickup.value);
              audioManager.playPickup('gold');
          }
          
          // Tutorial trigger for first pickup
          if (!tutorialSystem.isStepCompleted('pickups')) {
            tutorialSystem.trigger('first_pickup');
          }
          
          // Pickup effect with sparkles
          particleSystem.emit("pickup", pickup.position);
          particleSystem.emit("sparkle", pickup.position);
          pickup.markedForDeletion = true;
      }
  }
  
  // Clean up deleted pickups using filter
  pickups = pickups.filter(p => !p.markedForDeletion);
  
  // Track damage taken for perfect wave achievement
  if (player.hp < player.maxHp) {
    waveTookDamage = true;
    achievementSystem.incrementStat('damageTaken', 1);
  }
  
  // Game Over Check
  if (player.hp <= 0) {
      // Clear all active timeouts
      for (const timeoutId of activeTimeouts) {
        clearTimeout(timeoutId);
      }
      activeTimeouts = [];
      
      // Achievement tracking
      achievementSystem.incrementStat('deathCount', 1);
      achievementSystem.updateStats({
        highestWave: Math.max(achievementSystem.getStats().highestWave, waveNumber),
        longestRun: Math.max(achievementSystem.getStats().longestRun, Math.floor(totalRunTime))
      });
      
      // Challenge completion
      if (challengeMode) {
        dailyChallenges.completeChallenge(waveNumber, Math.floor(runGold));
      }
      
      // Show meta progression tutorial
      if (!tutorialSystem.isStepCompleted('meta_progression')) {
        tutorialSystem.showStep('meta_progression');
      }
      
      // Show detailed Game Over screen
      const gameOverUI = new GameOverUI();
      gameOverUI.show({
        wavesCompleted: waveNumber - 1,
        survivalTime: totalRunTime,
        kills: achievementSystem.getStats().totalKills,
        finalLevel: player.level,
        goldEarned: runGold,
        damageDealt: achievementSystem.getStats().damageDealt || 0,
        damageTaken: achievementSystem.getStats().damageTaken || 0,
        perfectWaves: achievementSystem.getStats().perfectWaves || 0,
        achievementsUnlocked: [] // TODO: Track newly unlocked achievements
      }, () => {
        // Callback when returning to menu
        progression.addGold(runGold);
        isGameRunning = false;
        challengeMode = false;
        
        // Return to menu with transition
        sceneTransition.loadingTransition('Zurück zum Menü', () => {
          audioManager.playMenuMusic();
          ui.showMenu();
        }, 1.2);
      });
  }

  // Update UI
  ui.update(player, runGold, waveTime);
  
  // Update ability UI
  if (abilitySystem) {
    ui.updateAbilities(abilitySystem.getAbilities());
  }
  
  // Update weapon UI
  if (player.weaponSystem) {
    ui.updateWeapon(player.weaponSystem.getCurrentWeapon());
  }
  
  // Update synergy UI
  ui.updateSynergies(upgradeSystem.getActiveSynergies());
  
  // Update music based on game state
  audioManager.updateMusic(enemies.length, boss !== null);
  
  } // End of update block (only when not paused)
  
  // --- Render (always when game is running, even when paused) ---
  if (isGameRunning) {
  
  // Update particles and screen shake even when paused for smooth visuals
  particleSystem.update(dt);
  screenShake.update(dt);
  
  // Apply screen shake
  screenShake.apply(ctx);
  
  // Background
  if (bgPattern) {
      ctx.fillStyle = bgPattern;
      ctx.save();
      ctx.scale(4, 4); // Scale up pixel art tiles
      ctx.fillRect(0, 0, canvas.width / 4, canvas.height / 4);
      ctx.restore();
  } else {
      ctx.fillStyle = "#222";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  
  // Draw ambient particles for atmosphere
  drawAmbientParticles(ctx);
  
  // Draw playable area boundary
  boundary.drawBoundary(ctx);

  pickups.forEach(p => p.draw(ctx));
  enemies.forEach(e => e.draw(ctx));
  if (boss) boss.draw(ctx);
  player.draw(ctx);
  
  // Draw laser if active
  if (player.weaponSystem && player.weaponSystem.isLaserActive()) {
    player.weaponSystem.drawLaser(ctx, player);
  }
  
  projectiles.forEach(p => p.draw(ctx));
  enemyProjectiles.forEach(ep => ep.draw(ctx));
  
  // Draw particles on top
  particleSystem.draw(ctx);
  
  // Draw UI improvements
  if (damageNumbers) damageNumbers.render(ctx);
  if (comboCounter) comboCounter.render(ctx, 20, 120);
  if (miniMap) miniMap.render(ctx, player, enemies, pickups);
  
  // Reset screen shake transform
  screenShake.reset(ctx);
  
  // Draw vignette effect
  const vignetteGradient = ctx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, canvas.width * 0.3,
    canvas.width / 2, canvas.height / 2, canvas.width * 0.7
  );
  vignetteGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignetteGradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
  ctx.fillStyle = vignetteGradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw screen flash effect
  if (screenFlashIntensity > 0) {
    ctx.fillStyle = screenFlashColor.replace(')', `, ${screenFlashIntensity})`).replace('rgb', 'rgba');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  
  // Draw low health warning flash
  if (player.hp < player.maxHp * 0.2) {
    const pulseIntensity = 0.1 + Math.sin(Date.now() * 0.01) * 0.1;
    ctx.fillStyle = `rgba(255, 0, 0, ${pulseIntensity})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  
  } // End of render block
});

// Initialize systems when page loads
document.addEventListener('DOMContentLoaded', () => {
  initializeSystems();
});

// Hotkey for Skill Tree (T key)
window.addEventListener('keydown', (e) => {
  if (e.key === 't' || e.key === 'T') {
    if (!isGameRunning && skillTreeUI) {
      skillTreeUI.setGold(progression.stats.gold);
      skillTreeUI.show(progression.stats.gold);
    }
  }
  
  // Toggle Mini-Map (M key)
  if (e.key === 'm' || e.key === 'M') {
    if (miniMap) {
      miniMap.toggle();
    }
  }
});

// Initial state
initializeSystems();

ui.showMenu();
loop.start();

// Setup settings button in main menu
const settingsBtn = document.getElementById('settings-btn');
if (settingsBtn) {
  settingsBtn.addEventListener('click', () => {
    const settingsUI = new SettingsUI();
    settingsUI.show();
  });
}

// Function to update onboarding checklist display
function updateOnboardingChecklist() {
  const checklistContainer = document.getElementById('onboarding-checklist');
  if (checklistContainer && onboardingChecklist) {
    checklistContainer.innerHTML = onboardingChecklist.render();
  }
}

// Make it globally accessible for GameUI
(window as any).updateOnboardingChecklist = updateOnboardingChecklist;

// Initial checklist render
updateOnboardingChecklist();

// Start menu music after user interaction (click anywhere)
let musicStarted = false;
const startMenuMusic = () => {
  if (!musicStarted) {
    musicStarted = true;
    audioManager.playMenuMusic();
    document.removeEventListener('click', startMenuMusic);
    document.removeEventListener('keydown', startMenuMusic);
  }
};
document.addEventListener('click', startMenuMusic);
document.addEventListener('keydown', startMenuMusic);
