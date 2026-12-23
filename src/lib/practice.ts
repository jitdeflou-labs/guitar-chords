import { family, position, type PositionId, type Root } from '../data/chords/catalog.ts'

export class Practice {
  active: PositionId = 'Am'
  root: Root = 'A'
  automatic = false
  tabVisible = true
  comparing = false
  columns: PositionId[] = [this.active]

  // Browsing a family never commits an arbitrary default voicing.
  browse(root: Root) {
    this.root = root
    const choices = family(root)
    if (choices.length === 1) this.select(choices[0]!.id)
  }

  select(id: PositionId) {
    this.active = id
    this.root = position(id).root
    if (!this.comparing) this.columns = [id]
    else if (!this.columns.includes(id)) this.columns.push(id)
  }

  toggleComparison() {
    this.comparing = !this.comparing
    this.columns = [this.active]
  }

  remove(id: PositionId) {
    const index = this.columns.indexOf(id)
    if (index === -1 || this.columns.length === 1) return
    this.columns.splice(index, 1)
    if (id === this.active) this.select(this.columns[index] ?? this.columns[index - 1]!)
  }
}
