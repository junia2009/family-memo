import { useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { newItem } from '../checklist'

function EditRow({ item, number, autoFocus, onText, onKeyDown, onRemove }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id })
  const label = `項目 ${number}`

  return (
    <div
      ref={setNodeRef}
      className={`checklist-edit-row${isDragging ? ' dragging' : ''}`}
      // 縦にだけ動かす
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="checklist-grip"
        {...attributes}
        {...listeners}
        aria-label={`${item.text || '空の項目'}を並べ替え`}
        title="長押しして移動"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 4.5H14M2 8H14M2 11.5H14" />
        </svg>
      </button>
      <input
        type="text"
        value={item.text}
        placeholder="項目を入力"
        aria-label={item.from ? `${label}（${item.from}）` : label}
        title={item.from || undefined}
        autoFocus={autoFocus}
        onChange={(e) => onText(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <button
        type="button"
        className="checklist-remove"
        aria-label={`${item.text || '空の項目'}を削除`}
        onClick={onRemove}
      >
        ✕
      </button>
    </div>
  )
}

export default function ChecklistEditor({ items, setItems }) {
  const [focusId, setFocusId] = useState(null) // 追加した直後の項目にカーソルを移す
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // index の位置に空の項目を追加
  const addItem = (index) => {
    const item = newItem()
    setItems((prev) => [...prev.slice(0, index), item, ...prev.slice(index)])
    setFocusId(item.id)
  }

  const handleKeyDown = (e, index) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault() // フォームの送信を防ぎ、次の項目へ
    if (items[index].text.trim()) addItem(index + 1)
  }

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    setItems((prev) => {
      const from = prev.findIndex((item) => item.id === active.id)
      const to = prev.findIndex((item) => item.id === over.id)
      return from < 0 || to < 0 ? prev : arrayMove(prev, from, to)
    })
  }

  return (
    <div className="checklist-editor">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          {items.map((item, i) => (
            <EditRow
              key={item.id}
              item={item}
              number={i + 1}
              autoFocus={item.id === focusId}
              onText={(text) =>
                setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, text } : p)))
              }
              onKeyDown={(e) => handleKeyDown(e, i)}
              onRemove={() => setItems((prev) => prev.filter((p) => p.id !== item.id))}
            />
          ))}
        </SortableContext>
      </DndContext>
      {items.length > 1 && <small>左の ≡ を長押しすると、順番を変えられます</small>}
      <button type="button" className="checklist-add" onClick={() => addItem(items.length)}>
        ☑️ チェック項目を追加
      </button>
    </div>
  )
}
