// 轻量行为树引擎
export class BehaviorTree {
  constructor(root) {
    this.root = root;
  }

  tick(blackboard) {
    return this.root.execute(blackboard);
  }
}

// 行为树节点基类
class Node {
  constructor(name) {
    this.name = name;
  }
  execute(bb) { return 'failure'; }
}

// 顺序节点：依次执行所有子节点，全部成功则成功
export class Sequence extends Node {
  constructor(name, children = []) {
    super(name);
    this.children = children;
  }
  execute(bb) {
    for (const child of this.children) {
      const result = child.execute(bb);
      if (result === 'failure') return 'failure';
      if (result === 'running') return 'running';
    }
    return 'success';
  }
}

// 选择节点：依次执行，任一成功即成功
export class Selector extends Node {
  constructor(name, children = []) {
    super(name);
    this.children = children;
  }
  execute(bb) {
    for (const child of this.children) {
      const result = child.execute(bb);
      if (result === 'success') return 'success';
      if (result === 'running') return 'running';
    }
    return 'failure';
  }
}

// 条件节点
export class Condition extends Node {
  constructor(name, fn) {
    super(name);
    this.fn = fn;
  }
  execute(bb) {
    return this.fn(bb) ? 'success' : 'failure';
  }
}

// 行动节点
export class Action extends Node {
  constructor(name, fn) {
    super(name);
    this.fn = fn;
  }
  execute(bb) {
    return this.fn(bb) || 'success';
  }
}

// 修饰节点：反转结果
export class Inverter extends Node {
  constructor(name, child) {
    super(name);
    this.child = child;
  }
  execute(bb) {
    const result = this.child.execute(bb);
    if (result === 'success') return 'failure';
    if (result === 'failure') return 'success';
    return result;
  }
}
