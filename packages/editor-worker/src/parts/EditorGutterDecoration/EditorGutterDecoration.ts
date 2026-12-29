export type EditorGutterDecorationType = 'added' | 'deleted' | 'modified'

export interface EditorGutterMarkerDecoration {
  readonly rowIndex: number
  readonly type: EditorGutterDecorationType
}

export interface EditorGutterCommandDecoration {
  readonly args?: readonly unknown[]
  readonly commandId: string
  readonly label: string
  readonly rowIndex: number
  readonly type: 'command'
}

export type EditorGutterDecoration = EditorGutterMarkerDecoration | EditorGutterCommandDecoration
