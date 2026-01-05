import LogicFlow from '@logicflow/core';
import { RectNode, RectNodeModel } from '@logicflow/core';

// === Estoque Node ===
class EstoqueNodeModel extends RectNodeModel {
  setAttributes() {
    this.width = 100;
    this.height = 60;
    this.stroke = '#2563eb';
    this.fill = '#eff6ff';
    this.radius = 4;
  }
}
class EstoqueNodeView extends RectNode {
}

// === Financeiro Node ===
class FinanceiroNodeModel extends RectNodeModel {
  setAttributes() {
     this.width = 100;
     this.height = 60;
     this.stroke = '#16a34a';
     this.fill = '#f0fdf4';
     this.radius = 4;
  }
}
class FinanceiroNodeView extends RectNode {
}

export const registerCustomNodes = (lf: LogicFlow) => {
  lf.register({
    type: 'estoque',
    model: EstoqueNodeModel,
    view: EstoqueNodeView,
  });

  lf.register({
    type: 'financeiro',
    model: FinanceiroNodeModel,
    view: FinanceiroNodeView,
  });
};
