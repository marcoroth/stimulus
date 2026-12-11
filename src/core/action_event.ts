export interface ActionEvent extends Event {
  // oxlint-disable-next-line typescript/no-explicit-any -- public API: params are read without casts, like `params.id`
  params: { [key: string]: any }
}
