export interface Option {
    id: number
    name: string
}

/** The stages and groups a template can be narrowed to. */
export interface TemplateTargets {
    stages: Option[]
    groups: Option[]
}

export interface BirthdayTemplate {
    id: number
    name: string
    message: string
    stage_id: number | null
    group_id: number | null
    gender: 'male' | 'female' | null
    priority: number
    is_active: boolean
    stage: Option | null
    group: Option | null
}

export interface TemplateForm {
    name: string
    message: string
    stage_id: string
    group_id: string
    gender: string
    priority: number
    is_active: boolean
}

export const emptyTemplateForm: TemplateForm = {
    name: '',
    message: '',
    stage_id: '',
    group_id: '',
    gender: '',
    priority: 0,
    is_active: true,
}

export function templateToForm(template: BirthdayTemplate): TemplateForm {
    return {
        name: template.name,
        message: template.message,
        stage_id: template.stage_id ? String(template.stage_id) : '',
        group_id: template.group_id ? String(template.group_id) : '',
        gender: template.gender ?? '',
        priority: template.priority,
        is_active: template.is_active,
    }
}
