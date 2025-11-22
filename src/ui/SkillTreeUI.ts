import { SkillTree } from '../state/SkillTree';
import type { SkillNode } from '../state/SkillTree';

export class SkillTreeUI {
  private skillTree: SkillTree;
  private container: HTMLDivElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private isVisible: boolean = false;
  private onCloseCallback?: () => void;
  private currentGold: number = 0;

  constructor(skillTree: SkillTree) {
    this.skillTree = skillTree;
  }

  public show(currentGold: number): void {
    this.currentGold = currentGold;
    this.isVisible = true;
    
    if (!this.container) {
      this.createUI();
    } else {
      this.container.style.display = 'flex';
      this.updateUI();
    }
  }

  public hide(): void {
    this.isVisible = false;
    if (this.container) {
      this.container.style.display = 'none';
    }
  }

  public setGold(amount: number): void {
    this.currentGold = amount;
    if (this.isVisible) {
      this.updateGoldDisplay();
    }
  }

  public onClose(callback: () => void): void {
    this.onCloseCallback = callback;
  }

  private createUI(): void {
    this.container = document.createElement('div');
    this.container.id = 'skill-tree-ui';
    this.container.className = 'skill-tree-overlay';
    
    this.container.innerHTML = `
      <div class="skill-tree-container">
        <div class="skill-tree-header">
          <h1 class="pixel-text-glow-blue">SKILL TREE</h1>
          <div class="skill-tree-stats">
            <div class="stat-display">
              <span class="stat-label">GOLD:</span>
              <span class="stat-value pixel-text-glow-gold" id="skill-gold">${this.currentGold}</span>
            </div>
            <div class="stat-display">
              <span class="stat-label">POINTS:</span>
              <span class="stat-value pixel-text-glow-blue">${this.skillTree.getTotalSkillPoints()}</span>
            </div>
          </div>
          <button class="close-btn pixel-btn-danger" id="skill-tree-close">X</button>
        </div>

        <div class="skill-tree-tabs">
          <button class="tab-btn active" data-category="offense">[ATK] OFFENSE</button>
          <button class="tab-btn" data-category="defense">[DEF] DEFENSE</button>
          <button class="tab-btn" data-category="utility">[UTL] UTILITY</button>
        </div>

        <div class="skill-tree-content" style="position: relative;">
          <canvas id="skill-tree-canvas" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1;"></canvas>
          <div style="position: relative; z-index: 2;">
            ${this.renderCategory('offense')}
            ${this.renderCategory('defense')}
            ${this.renderCategory('utility')}
          </div>
        </div>

        <div class="skill-tree-footer">
          <button class="reset-btn pixel-btn pixel-btn-danger" id="skill-tree-reset">[RESET] COST: 1000 GOLD</button>
        </div>
      </div>
    `;

    document.body.appendChild(this.container);
    this.addStyles();
    this.attachEventListeners();
    
    // Setup canvas for skill connections
    this.canvas = document.getElementById('skill-tree-canvas') as HTMLCanvasElement;
    if (this.canvas) {
      const content = this.container.querySelector('.skill-tree-content') as HTMLElement;
      if (content) {
        this.canvas.width = content.scrollWidth;
        this.canvas.height = content.scrollHeight;
      }
    }
    
    // Draw connections after a short delay to ensure DOM is ready
    setTimeout(() => this.drawConnections(), 100);
  }

  private renderCategory(category: 'offense' | 'defense' | 'utility'): string {
    const skills = this.skillTree.getSkillsByCategory(category);
    const tiers = [1, 2, 3];

    return `
      <div class="skill-category" data-category="${category}" ${category === 'offense' ? '' : 'style="display:none;"'}>
        ${tiers.map(tier => `
          <div class="skill-tier">
            <div class="tier-label">Tier ${tier}</div>
            <div class="skills-grid">
              ${skills.filter(s => s.tier === tier).map(skill => this.renderSkillNode(skill)).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  private renderSkillNode(skill: SkillNode): string {
    const canUnlock = this.skillTree.canUnlock(skill.id);
    const cost = skill.cost(skill.currentLevel);
    const canAfford = this.currentGold >= cost;
    const isMaxed = skill.currentLevel >= skill.maxLevel;
    
    let statusClass = '';
    if (isMaxed) statusClass = 'maxed';
    else if (!canUnlock) statusClass = 'locked';
    else if (!canAfford) statusClass = 'too-expensive';

    return `
      <div class="skill-node ${statusClass}" data-skill-id="${skill.id}" data-skill-requires="${skill.requires?.join(',') || ''}">
        <div class="skill-icon">${skill.icon}</div>
        <div class="skill-name pixel-text-shadow">${skill.name}</div>
        <div class="skill-level pixel-text-glow-blue">LVL ${skill.currentLevel}/${skill.maxLevel}</div>
        <div class="skill-description pixel-text-shadow">${skill.description}</div>
        
        ${skill.requires && skill.requires.length > 0 ? `
          <div class="skill-requirements">
            REQ: ${skill.requires.map(reqId => {
              const reqSkill = this.skillTree.getSkill(reqId);
              return reqSkill ? reqSkill.name : reqId;
            }).join(', ')}
          </div>
        ` : ''}
        
        ${!isMaxed ? `
          <button class="skill-upgrade-btn pixel-btn" data-skill-id="${skill.id}" ${!canUnlock || !canAfford ? 'disabled' : ''}>
            ${canUnlock ? `UPGRADE ${cost}G` : 'LOCKED'}
          </button>
        ` : `
          <div class="skill-maxed pixel-text-glow-gold">[MAX]</div>
        `}
      </div>
    `;
  }

  private addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .skill-tree-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.95);
        z-index: 2000;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: pixelFadeIn 0.2s steps(2);
        font-family: 'VT323', monospace;
      }

      .skill-tree-container {
        background: var(--pixel-gray-dark);
        border: var(--pixel-border-width) solid var(--pixel-cyan);
        width: 90%;
        max-width: 1200px;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        box-shadow: 
          8px 8px 0 var(--pixel-black),
          inset 2px 2px 0 var(--pixel-gray),
          inset -2px -2px 0 var(--pixel-black);
        overflow: hidden;
      }

      .skill-tree-header {
        padding: 16px 24px;
        background: var(--pixel-gray-darker);
        border-bottom: var(--pixel-border-width) solid var(--pixel-cyan);
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .skill-tree-header h1 {
        margin: 0;
        font-size: 36px;
      }

      .skill-tree-stats {
        display: flex;
        gap: 24px;
      }

      .stat-display {
        display: flex;
        gap: 8px;
        align-items: center;
      }

      .stat-label {
        color: var(--pixel-gray-lighter);
        font-size: 20px;
      }

      .stat-value {
        font-size: 24px;
      }

      .close-btn {
        width: 40px;
        height: 40px;
        font-size: 24px;
        padding: 4px;
      }

      .skill-tree-tabs {
        display: flex;
        padding: 0;
        background: var(--pixel-gray-darker);
        border-bottom: 2px solid var(--pixel-gray);
      }

      .tab-btn {
        flex: 1;
        padding: 12px;
        background: transparent;
        border: none;
        border-bottom: var(--pixel-border-width) solid transparent;
        color: var(--pixel-gray-lighter);
        font-size: 20px;
        font-family: 'VT323', monospace;
        cursor: pointer;
        transition: none;
      }

      .tab-btn:hover {
        background: var(--pixel-gray-dark);
        color: var(--pixel-white);
      }

      .tab-btn.active {
        color: var(--pixel-cyan);
        border-bottom-color: var(--pixel-cyan);
        background: var(--pixel-gray-dark);
      }

      .skill-tree-content {
        flex: 1;
        overflow-y: auto;
        padding: 30px;
      }

      .skill-category {
        display: none;
      }

      .skill-category[data-category="offense"] {
        display: block;
      }

      .skill-tier {
        margin-bottom: 30px;
      }

      .tier-label {
        font-size: 28px;
        color: var(--pixel-cyan);
        margin-bottom: 12px;
        text-transform: uppercase;
        letter-spacing: 2px;
        text-shadow: 2px 2px 0 var(--pixel-black);
      }

      .skills-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 16px;
      }

      .skill-node {
        background: var(--pixel-gray-dark);
        border: var(--pixel-border-width) solid var(--pixel-gray-light);
        padding: 16px;
        transition: none;
        box-shadow: 
          4px 4px 0 var(--pixel-black),
          inset 2px 2px 0 var(--pixel-gray),
          inset -2px -2px 0 var(--pixel-black);
      }

      .skill-node:hover {
        transform: translate(2px, 2px);
        border-color: var(--pixel-cyan);
        box-shadow: 
          2px 2px 0 var(--pixel-black),
          inset 2px 2px 0 var(--pixel-gray),
          inset -2px -2px 0 var(--pixel-black);
      }

      .skill-node.locked {
        opacity: 0.6;
        background: var(--pixel-gray-darker);
      }

      .skill-node.too-expensive {
        border-color: var(--pixel-red);
      }

      .skill-node.maxed {
        border-color: var(--pixel-green);
        background: var(--pixel-gray);
      }

      .skill-icon {
        font-size: 56px;
        text-align: center;
        margin-bottom: 8px;
      }

      .skill-name {
        font-size: 20px;
        color: var(--pixel-white);
        text-align: center;
        margin-bottom: 6px;
      }

      .skill-level {
        text-align: center;
        font-size: 16px;
        margin-bottom: 8px;
      }

      .skill-description {
        color: var(--pixel-gray-lighter);
        font-size: 16px;
        line-height: 1.4;
        margin-bottom: 10px;
        min-height: 70px;
      }

      .skill-requirements {
        font-size: 14px;
        color: var(--pixel-orange);
        margin-bottom: 10px;
        padding: 6px;
        background: var(--pixel-gray-darker);
        border: 2px solid var(--pixel-orange);
      }

      .skill-upgrade-btn {
        width: 100%;
        padding: 8px;
        font-size: 16px;
        font-family: 'VT323', monospace;
      }

      .skill-upgrade-btn:disabled {
        background: var(--pixel-gray);
        border-color: var(--pixel-gray-light);
        cursor: not-allowed;
        opacity: 0.6;
      }

      .skill-maxed {
        text-align: center;
        padding: 8px;
        background: var(--pixel-gray-darker);
        border: 2px solid var(--pixel-green);
        font-size: 18px;
      }

      .skill-tree-footer {
        padding: 16px 24px;
        background: var(--pixel-gray-darker);
        border-top: var(--pixel-border-width) solid var(--pixel-cyan);
        display: flex;
        justify-content: center;
      }

      .reset-btn {
        padding: 10px 24px;
        font-size: 18px;
      }

      /* Scrollbar Styling */
      .skill-tree-content::-webkit-scrollbar {
        width: 16px;
      }

      .skill-tree-content::-webkit-scrollbar-track {
        background: var(--pixel-gray-darker);
        border: 2px solid var(--pixel-gray);
      }

      .skill-tree-content::-webkit-scrollbar-thumb {
        background: var(--pixel-cyan);
        border: 2px solid var(--pixel-black);
      }
      
      .skill-tree-content::-webkit-scrollbar-thumb:hover {
        background: var(--pixel-cyan-light);
      }
    `;
    document.head.appendChild(style);
  }

  private attachEventListeners(): void {
    if (!this.container) return;

    // Close button
    const closeBtn = this.container.querySelector('#skill-tree-close');
    closeBtn?.addEventListener('click', () => {
      this.hide();
      if (this.onCloseCallback) {
        this.onCloseCallback();
      }
    });

    // Tab buttons
    const tabBtns = this.container.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.target as HTMLButtonElement;
        const category = target.dataset.category;
        
        // Update active tab
        tabBtns.forEach(b => b.classList.remove('active'));
        target.classList.add('active');
        
        // Show correct category
        const categories = this.container!.querySelectorAll('.skill-category');
        categories.forEach(cat => {
          const catEl = cat as HTMLElement;
          catEl.style.display = catEl.dataset.category === category ? 'block' : 'none';
        });
      });
    });

    // Skill upgrade buttons
    const upgradeBtns = this.container.querySelectorAll('.skill-upgrade-btn');
    upgradeBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.target as HTMLButtonElement;
        const skillId = target.dataset.skillId;
        if (skillId) {
          this.upgradeSkill(skillId);
        }
      });
    });

    // Reset button
    const resetBtn = this.container.querySelector('#skill-tree-reset');
    resetBtn?.addEventListener('click', () => {
      this.showResetConfirmation();
    });
  }

  private upgradeSkill(skillId: string): void {
    const result = this.skillTree.upgrade(skillId, this.currentGold);
    if (result.success) {
      this.currentGold = result.newGold;
      this.updateUI();
    }
  }

  private updateUI(): void {
    if (!this.container) return;

    // Update content
    const content = this.container.querySelector('.skill-tree-content');
    if (content) {
      content.innerHTML = `
        ${this.renderCategory('offense')}
        ${this.renderCategory('defense')}
        ${this.renderCategory('utility')}
      `;

      // Show active category
      const activeTab = this.container.querySelector('.tab-btn.active') as HTMLElement;
      const activeCategory = activeTab?.dataset.category || 'offense';
      const categories = content.querySelectorAll('.skill-category');
      categories.forEach(cat => {
        const catEl = cat as HTMLElement;
        catEl.style.display = catEl.dataset.category === activeCategory ? 'block' : 'none';
      });

      // Reattach upgrade button listeners
      const upgradeBtns = content.querySelectorAll('.skill-upgrade-btn');
      upgradeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          const target = e.target as HTMLButtonElement;
          const skillId = target.dataset.skillId;
          if (skillId) {
            this.upgradeSkill(skillId);
          }
        });
      });
    }

    this.updateGoldDisplay();
    
    // Redraw connections after UI update
    setTimeout(() => this.drawConnections(), 100);
  }

  private updateGoldDisplay(): void {
    const goldEl = this.container?.querySelector('#skill-gold');
    if (goldEl) {
      goldEl.textContent = this.currentGold.toString();
    }
  }

  private drawConnections(): void {
    if (!this.canvas) return;
    
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    
    const content = this.container?.querySelector('.skill-tree-content') as HTMLElement;
    if (!content) return;
    
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.strokeStyle = '#737373'; // pixel-gray-light
    ctx.lineWidth = 2;
    
    // Get all skill nodes
    const skillNodes = content.querySelectorAll('.skill-node');
    
    skillNodes.forEach(node => {
      const skillId = (node as HTMLElement).dataset.skillId;
      const requires = (node as HTMLElement).dataset.skillRequires;
      
      if (!requires || !skillId) return;
      
      const requiredIds = requires.split(',').filter(id => id.trim());
      if (requiredIds.length === 0) return;
      
      const nodeRect = node.getBoundingClientRect();
      const contentRect = content.getBoundingClientRect();
      
      const nodeX = nodeRect.left - contentRect.left + nodeRect.width / 2 + content.scrollLeft;
      const nodeY = nodeRect.top - contentRect.top + nodeRect.height / 2 + content.scrollTop;
      
      requiredIds.forEach(requiredId => {
        const requiredNode = content.querySelector(`[data-skill-id="${requiredId}"]`);
        if (!requiredNode) return;
        
        const reqRect = requiredNode.getBoundingClientRect();
        const reqX = reqRect.left - contentRect.left + reqRect.width / 2 + content.scrollLeft;
        const reqY = reqRect.top - contentRect.top + reqRect.height / 2 + content.scrollTop;
        
        // Check if skill is unlocked
        const skill = this.skillTree.getSkill(skillId);
        const canUnlock = skill ? this.skillTree.canUnlock(skillId) : false;
        const isUnlocked = skill && skill.currentLevel > 0;
        
        // Set color based on unlock status
        if (isUnlocked) {
          ctx.strokeStyle = '#22d3ee'; // pixel-cyan-light (unlocked)
        } else if (canUnlock) {
          ctx.strokeStyle = '#eab308'; // pixel-yellow (available)
        } else {
          ctx.strokeStyle = '#737373'; // pixel-gray-light (locked)
        }
        
        // Draw connection line
        ctx.beginPath();
        ctx.moveTo(reqX, reqY);
        ctx.lineTo(nodeX, nodeY);
        ctx.stroke();
        
        // Draw arrow
        this.drawArrow(ctx, reqX, reqY, nodeX, nodeY);
      });
    });
  }

  private drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const arrowSize = 8;
    
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - arrowSize * Math.cos(angle - Math.PI / 6),
      y2 - arrowSize * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - arrowSize * Math.cos(angle + Math.PI / 6),
      y2 - arrowSize * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  }

  private showResetConfirmation(): void {
    const confirmDialog = document.createElement('div');
    confirmDialog.className = 'reset-confirmation';
    confirmDialog.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.9);
      z-index: 3000;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    
    const resetCost = 1000;
    const currentGold = this.currentGold;
    const goldAfterReset = currentGold - resetCost;
    const totalPoints = this.skillTree.getTotalSkillPoints();
    
    confirmDialog.innerHTML = `
      <div class="pixel-panel pixel-corner" style="padding: 40px; min-width: 500px; text-align: center;">
        <h2 class="pixel-text-glow-red" style="font-size: 32px; margin-bottom: 20px;">
          RESET ALL SKILLS?
        </h2>
        
        <div style="text-align: left; margin-bottom: 20px; padding: 20px; background: var(--pixel-gray-darker);">
          <div style="font-size: 20px; margin-bottom: 8px;">Dies wird:</div>
          <div style="font-size: 18px; margin: 4px 0;">• Alle ${totalPoints} Skill-Punkte entfernen</div>
          <div style="font-size: 18px; margin: 4px 0;">• Skill-Punkte zurückerstatten</div>
          <div style="font-size: 18px; margin: 4px 0; color: var(--pixel-red-light);">• ${resetCost} GOLD kosten</div>
        </div>
        
        <div style="margin-bottom: 20px; padding: 16px; background: var(--pixel-gray-dark); border: 2px solid var(--pixel-yellow);">
          <div style="font-size: 20px; display: flex; justify-content: space-between;">
            <span>Aktuelles Gold:</span>
            <span class="pixel-text-glow-gold">${currentGold}</span>
          </div>
          <div style="font-size: 20px; display: flex; justify-content: space-between; margin-top: 8px;">
            <span>Nach Reset:</span>
            <span class="${goldAfterReset >= 0 ? 'pixel-text-glow-gold' : 'pixel-text-glow-red'}">${goldAfterReset}</span>
          </div>
        </div>
        
        <div style="display: flex; gap: 16px; justify-content: center;">
          <button class="pixel-btn pixel-btn-danger" id="confirm-reset" ${goldAfterReset < 0 ? 'disabled' : ''}>
            RESET BESTÄTIGEN
          </button>
          <button class="pixel-btn" id="cancel-reset">
            ABBRECHEN
          </button>
        </div>
        
        ${goldAfterReset < 0 ? `
          <div class="pixel-text-glow-red" style="margin-top: 16px; font-size: 18px;">
            NICHT GENUG GOLD!
          </div>
        ` : ''}
      </div>
    `;
    
    document.body.appendChild(confirmDialog);
    
    // Event Listeners
    document.getElementById('confirm-reset')?.addEventListener('click', () => {
      if (goldAfterReset >= 0) {
        this.currentGold = goldAfterReset;
        this.skillTree.reset();
        this.updateUI();
      }
      confirmDialog.remove();
    });
    
    document.getElementById('cancel-reset')?.addEventListener('click', () => {
      confirmDialog.remove();
    });
  }

  public destroy(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }
}
