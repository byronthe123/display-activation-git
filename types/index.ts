import { Knex } from "knex";

export interface TypedRequestBody<T> extends Express.Request {
    body: T;
}

export interface IMap<T> {
    [key: string]: T;
    [key: number]: T;

}

export interface IParameter {
    name: string,
    type: any,
    value: string | number | boolean | null
}

export type FileType = 'image' | 'image/png' | 'image/jpeg' | 'image/jpg' | 'application/pdf' | 'video' | 'video/mp4' | 'video/webm' | 'video/avi' | 'application/vnd.ms-excel' | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export interface IFile {
    base64: string;
    type: FileType;
}

export interface IBlobRecord {
    requiredName?: string,
    s_transaction_id: string,
    s_event_transaction_id?: string,
    s_file_name?: string
    s_mawb_id: string,
    s_container: string,
    s_type: string,
    s_file_type: string,
    s_created_by: string,
    t_created: string | Date
}

export interface IBlobFile extends IBlobRecord {
    file: IFile
}

export interface IUser {
    id: number;
    displayName: string;
    s_email: string;
    i_access_level: number;
    s_unit: string;
    b_airline: boolean;
    s_airline_codes: Array<string>;
    s_ip_subnet: string;
    additionalData: Record<string, string>;
    deviceInfo?: Device;
    darkMode: boolean;
}

export interface Device {
    id: number;
    deviceId: string;
    deviceName: string;
    createdBy: string;
    createdAt: Date;
    modifiedBy: string;
    modifiedAt: Date;
    unit: string;
    hidden: boolean;
}

export interface ICorpStation {
    id: number;
    s_unit: string;
    s_address: string;
    s_phone: string;
    s_firms_code: string;
    s_weekday_hours: string;
    s_weekend_hours: string;
    s_airport: string;
    i_add_first_free_day: number;
    i_add_second_free_day: number;
}

export interface ImagePickerAsset {
    uri: string;
    assetId?: string | null | undefined;
    width: number;
    height: number;
    type: "video" | "image";
    fileName?: string | null | undefined;
    fileSize?: number | undefined;
    exif?: Record<string, any> | null | undefined;
    base64: string;
    duration?: number | undefined;
}

export interface IVisualReporting {
    id: number;
    user_submitted: string;
    awb_uld: string;
    comments: string;
    time_submitted: string;
    file_name: string;
    file_link: string;
    collection_id: string;
    full_name: string;
    unit: string;
}

export interface IEmailData {
    to: string | Array<string>;
    cc?: string | Array<string>;
    bcc?: string;
    subject: string;
    html: string;
    attachments?: Array<ISendGridAttachment>;
    override?: boolean;
}

export interface ISendGridAttachment {
    content: string;
    filename: string;
    type: string;
    disposition: 'attachment';
}

export interface IEmployee {
    id: number;
    s_email: string;
    s_unit: string;
    i_employee_number: number;
    s_first_name: string;
    s_last_name: string;
    s_job_title: string;
    s_department: string;
    s_phone_num: string;
    s_status: string;
    t_created: string;
    s_created_by: string;
    t_modified: string;
    s_modified_by: string;
    i_access_level: number;
    b_internal: boolean;
    b_airline: boolean;
    s_airline_codes: string;
    s_work_type: string;
    d_hire: string;
    s_ip_subnet: string;
    s_photo_link: string;
}

export interface IFFM {
    id: number;
    s_parser_guid: string;
    s_message_type: string;
    i_unique: number;
    i_message_sequence: number;
    b_message_complete: boolean;
    b_has_continuation: boolean;
    s_flight_number: string;
    d_arrival_date: Date | string;
    t_scheduled_time: Date | string;
    s_pol: string;
    s_pou: string;
    s_aircraft_registration: string;
    t_actual_arrival: Date | string;
    s_flight_id: string;
    s_uld: string;
    s_uld_type: string;
    s_uld_number: string;
    s_uld_code: string;
    s_uld_remarks: string;
    s_uld_loading_indicator: string;
    s_mawb: string;
    s_origin: string;
    s_destination: string;
    s_pieces_type: string;
    i_actual_piece_count: number;
    f_weight: number;
    s_weight_type: string;
    i_pieces_total: number;
    s_volume: string;
    s_volume_unit: string;
    i_total_consignment_pieces: number;
    s_commodity: string;
    s_special_handling_code: string;
    s_movement_priority: string;
    s_customs_origin_code: string;
    s_onward_routing_booking_carrier_code: string;
    s_onward_routing_booking_destination: string;
    s_onward_routing_booking_flight_number: string;
    d_onward_routing_booking_Date_departure: Date | string;
    s_other_service_information: string;
    t_created: Date | string;
    s_created_by: string;
    t_modified: Date | string;
    s_modified_by: string;
    s_status: string;
    d_storage_first_free: Date | string;
    d_storage_second_free: Date | string;
    d_storage_third_free: Date | string;
    d_storage_start: Date | string;
    s_arrived_weekday: string;
    i_arrived_date: number;
    i_arrived_year: number;
    i_arrived_month: number;
    s_arrived_month: string;
    i_arrived_week: number;
    s_guid: string;
    s_airline_code: string;
    s_notes: string;
    b_customs_hold: boolean;
    b_usda_hold: boolean;
    b_hold: boolean;
    b_breakdown_hawb: boolean;
    s_flight_serial: string;
    s_procedure: string;
    d_departure_date: Date | string;
}

export interface IRack {
    id: number;
    t_created: Date | string;
    s_created_by: string;
    t_modified: Date | string;
    s_modified_by: string;
    s_status: string;
    s_unit: string;
    s_location: string;
    s_mawb: string;
    s_hawb: string;
    i_pieces: number;
    f_weight: number;
    s_airline: string;
    s_airline_code: string;
    i_airline_prefix: number | null;
    s_shc1: string;
    s_shc2: string;
    s_shc3: string;
    s_shc4: string;
    s_shc5: string;
    s_special_hanlding_code: string;
    s_notes: string;
    s_priority: string;
    t_delivered: Date | string;
    s_delivered_by: string;
    s_delivered_notes: string;
    t_delivered_notes: Date | string;
    s_guid: string;
    f_latitude: number;
    f_longitude: number;
    s_gps: string;
    d_flight: Date | string;
    s_flightnumber: string;
    s_flight_uld: string;
    s_tower: string;
    s_level: string;
    s_position: string;
    b_processed: boolean;
    t_processed: Date | string;
    s_processed_agent: string;
    b_delivered: boolean;
    s_delivered_agent: string;
    s_flight_id: string;
    s_platform: string;
    b_disabled: boolean;
    b_hold: boolean;
    b_breakdown_hawb: boolean;
    b_usda_hold: boolean;
    b_customs_hold: boolean;
    b_comat: boolean;
    b_general_order: boolean;
    s_destination: string;
    s_delivered_transaction_id: string | null;
    s_commodity: string;
}

export interface IULD {
    id: number;
    i_unique: number;
    s_flight_id: string;
    s_status: string;
    s_airline_code: string;
    s_flight_number: string;
    s_flight_serial: string;
    d_arrival_date: Date | string;
    s_origin: string;
    s_destination: string;
    f_weight: number;
    s_weight_type: string;
    i_pieces_total: number;
    s_volume: string;
    s_uld: string;
    s_uld_type: string;
    s_uld_number: string;
    s_uld_code: string;
    s_message_type: string;
    t_created: Date | string;
    s_created_by: string;
    s_modified_by: string;
    t_modified: Date | string;
    s_notes: string;
    s_pol: string;
    s_pou: string;
    s_user_accepted_uld: string;
    t_user_accepted_uld: string;
    s_user_opened_uld: string;
    t_user_opened_uld: string;
    s_user_closed_uld: string;
    t_user_closed_uld: string;
    s_shc: string;
    b_accepted: boolean;
    b_opened: boolean;
    b_closed: boolean;
    s_unit: string;
    s_platform: string;
    b_offloaded: boolean;
    b_message_complete: boolean;
    s_parser_guid: string;
    s_guid: string;
    s_procedure: string;
}

export type QueueStatus =
    | 'WAITING'
    | 'DOCUMENTING'
    | 'DOCUMENTED'
    | 'REJECTED'
    | 'DOCKING'
    | 'DOCK COMPLETED'
    | 'LEFT EARLY'
    | 'DOCK PROCESSING';

export type QueueState =
    | 'IMPORT'
    | 'EXPORT'
    | 'MIXED'
    | 'TRANSFER-IMPORT'
    | 'REJECTED';

export interface IQueue {
    id: number;
    t_created: string;
    s_created_by: string;
    t_modified: string;
    s_modified_by: string;
    s_unit: string;
    s_transaction_id: string;
    s_type: string;
    s_priority: string;
    s_state: QueueState;
    s_status: QueueStatus;
    s_mawb: string;
    s_mawb_id: string;
    s_airline: string;
    s_airline_code: string;
    s_trucking_company: string;
    s_trucking_driver: string;
    s_trucking_cell: string;
    b_trucking_sms: boolean;
    s_trucking_email: string;
    s_trucking_language: string;
    t_kiosk_start: string;
    t_kiosk_submitted: string;
    s_counter_ownership_agent: string;
    t_counter_ownership: string;
    t_counter_start: string;
    t_counter_end: string;
    s_abandoned_agent: string;
    t_abandoned: string;
    s_restored_agent: string;
    t_restored: string;
    s_restored_reason: string;
    s_notes: string;
    ic_counter_time_waited: string;
    ic_counter_time_processed: string;
    b_counter_reject: string;
    s_counter_reject_agent: string;
    t_counter_reject_time: string;
    s_counter_reject_reason: string;
    b_isc_paid: string;
    t_dock_door: string;
    s_dock_door_assigned: string;
    s_dock_ownership: string | null;
    t_dock_ownership: string;
    s_hawb: string;
    s_dock_door_guid: string;
    s_warehouse_productivity_guid: string;
    b_dock_reject: string;
    s_dock_reject_reason: string;
    s_dock_door: string | null;
    sm_driver_photo: string;
    t_dock_complete: string;
    s_dock_agent_completed: string;
    ic_total_engagement_time: string;
    i_feedbackscore: string;
    s_driver_photo_link: string;
    ic_warehouse_wait: string;
    sc_warehouse_ownership_username: string;
    s_logo?: string;
}

export interface IDockAwb extends IQueue {
    i_pieces: number;
    f_weight: number;
    s_destination: string;
    delivered: number;
    total: number;
    s_special_handling_code: string;
    s_agent_photo_link: string;
    s_first_name: string;
    s_last_name: string;
    rackData: Array<IRack>;
    validStatus: boolean;
    rackPieces: number;
    deliveredAcceptedPieces: number;
    validPieces: boolean;
}

export interface TransferTruck {
    id: number;
    guid: string;
    name: string;
    status: string;
    dockDoor?: number;
    agent?: string;
    modifiedBy: string;
    modifiedAt: Date;
    unit: string;
}

export interface TransferCargo {
    id: number;
    guid: string;
    rackGuid: string;
    truckGuid: string;
    dockDoor: number;
    status: string;
    loadedBy: string;
    approvedBy: string;
    modifiedBy: string;
    modifiedAt: Date;
}

export interface UnitedTruckCodeParams {
    breakdownAcceptance: boolean;
    load: boolean;
    dockDoor: number;
    truckName: string;
    overrideLocation?: string;
}

export interface UnitedLocationParams extends UnitedTruckCodeParams {
    s_unit: string;
    overrideLocation?: string;
}

export type ScannedItem = 'ULD' | 'AWB';
export interface UnitedPickupDropoffData {
    userId: string;
    name: string;
    scanDateTime: string;
    scannedCode: string;
    scannedItem: ScannedItem;
    scannerId: string;
    numberOfPiecesInCargo: number;
    scannedLoc: string;
}

export interface ExportDimension {
    id: number;
    mawbId: string;
    mawb: string;
    pieces: number;
    length: number;
    width: number;
    height: number;
    volume: number;
    density: number;
    weight: number;
    createdBy: string;
    created: Date | string;
    modifiedBy: string;
    modified: Date | string;
    notes: string;
    valid: boolean;
    transactionId: string;
    eventTransactionId: string;
    scanner: string;
    measurements: string;
}

export interface CargoSpectreScanner {
    id: number;
    name: string;
    unit: string;
    ipAddress: string;
    proxyEnabled: boolean;
    lastCalibrated: Date | string;
    notes: string;
    createdBy: string;
    created: Date | string;
    modifiedBy: string;
    modified: Date | string;
}

export interface Printer {
    id: number;
    name: string;
    ipAddress: string;
    unit: string;
    createdBy: string;
    createdAt: Date | string;
    modifiedBy: string;
    modifiedAt: Date | string; 
}

export interface ActivationCodes {
    code: string;
    device_id: string;
    session_id: string;
    expires_at: Date;
    device_info: string;
    status: string;
    created_at: Date;
}

export interface DeviceActivations {
    device_id: string;
    user_id: string;
    api_key: string;
    api_url: string;
    activated_at: Date;
    settings: string;
}