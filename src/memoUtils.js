// userName にとって未読か（まだ開いていないもの）。
// 自分のメモでも、買い物リストは相手が材料を追加すると readBy から外れて未読に戻る。
export const isUnreadFor = (memo, userName) =>
  !!memo.author &&
  (memo.author !== userName || !!memo.shopping) &&
  !(memo.readBy || []).includes(userName)
