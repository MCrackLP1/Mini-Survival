export interface ChecklistTask {
  id: string;
  label: string;
  completed: boolean;
}

export class OnboardingChecklist {
  private tasks: ChecklistTask[] = [
    { id: 'game_started', label: 'Spiel gestartet', completed: true },
    { id: 'character_selected', label: 'Charakter gewählt', completed: false },
    { id: 'wave_1', label: 'Wave 1 überlebt', completed: false },
    { id: 'level_3', label: 'Level 3 erreicht', completed: false },
    { id: 'first_upgrade', label: 'Permanentes Upgrade gekauft', completed: false },
  ];

  constructor() {
    this.load();
  }

  public complete(taskId: string): void {
    const task = this.tasks.find(t => t.id === taskId);
    if (task && !task.completed) {
      task.completed = true;
      this.save();
    }
  }

  public isCompleted(taskId: string): boolean {
    const task = this.tasks.find(t => t.id === taskId);
    return task ? task.completed : false;
  }

  public getTasks(): ChecklistTask[] {
    return this.tasks;
  }

  public getAllCompleted(): boolean {
    return this.tasks.every(t => t.completed);
  }

  public render(): string {
    return `
      <div class="checklist pixel-panel-compact" style="padding: 12px 16px;">
        <div class="pixel-text-glow-blue" style="font-size: 18px; margin-bottom: 8px;">
          ERSTE SCHRITTE:
        </div>
        ${this.tasks.map(task => `
          <div style="font-size: 16px; margin: 4px 0; color: ${task.completed ? 'var(--pixel-green-light)' : 'var(--pixel-gray-lighter)'};">
            ${task.completed ? '☑' : '☐'} ${task.label}
          </div>
        `).join('')}
      </div>
    `;
  }

  private save(): void {
    const data = {
      tasks: this.tasks
    };
    localStorage.setItem('onboarding_checklist', JSON.stringify(data));
  }

  private load(): void {
    const saved = localStorage.getItem('onboarding_checklist');
    if (saved) {
      const data = JSON.parse(saved);
      if (data.tasks) {
        // Merge saved data with current tasks (in case new tasks were added)
        this.tasks = this.tasks.map(task => {
          const savedTask = data.tasks.find((t: ChecklistTask) => t.id === task.id);
          return savedTask || task;
        });
      }
    }
  }

  public reset(): void {
    this.tasks.forEach(task => {
      if (task.id !== 'game_started') {
        task.completed = false;
      }
    });
    this.save();
  }
}

