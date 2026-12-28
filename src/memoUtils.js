// userName にとって未読か（相手が書いたメモで、まだ開いていないもの）
export const isUnreadFor = (memo, userName) =>
  !!memo.author && memo.author !== userName && !(memo.readBy || []).includes(userName)
