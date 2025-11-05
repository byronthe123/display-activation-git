const { Connection, Request, TYPES } = require('tedious');
import _ from 'lodash';
import {
    IParameter,
    FileType,
} from '../types';

const tediousConnectionConfig = {
    server: process.env.server,
    options: {
        encrypt: true,
        database: process.env.database,
        packetSize: 32768,
    },
    authentication: {
        type: 'default',
        options: {
            userName: process.env.db_username,
            password: process.env.db_password,
        },
    },
};

export const utils = {
    asyncHandler: (cb, customError = null) => {
        const errorHandler = (error, res) => {
            if (error && error.name === 'ValidationError') {
                return res.status(400).send(error);
            } else if (
                error &&
                (error.name === 'Forbidden' || error.name === 'RestrictedIP')
            ) {
                return res.status(403).json({
                    message: error.message,
                    error: error,
                });
            } else {
                return res.status(500).json({
                    message: error.message,
                    error: error,
                });
            }
        };

        return async (req, res, next) => {
            try {
                await cb(req, res, next);
            } catch (error) {
                const user = req.headers.user;

                const emailData = {
                    subject: 'EOS API ERROR',
                    html: `
                        <p>${req.originalUrl}</p>
                        <p>${error}</p>
                        <p>User: ${user}</p>
                    `,
                    to: ['messages@choice.aero', 'byron@choice.aero'],
                    override: true,
                    alt: true,
                };

                // console.log(`--------------------- ${user} ---------------------`);

                console.log(error);

                if (customError) {
                    error.name = customError.name;
                    error.message = customError.message;
                }

                return errorHandler(error, res);
            }
        };
    },

    sqlToJson: (dataArray) => {
        const array = [];

        for (let i = 0; i < dataArray.length; i++) {
            const object = {};
            for (let j = 0; j < dataArray[i].length; j++) {
                object[dataArray[0][j].metadata.colName] =
                    dataArray[i][j].value;
            }
            array.push(object);
        }

        return array;
    },

    resolveType: (string: string) => {
        const strArray = Array.from(string);
        const prefix = strArray[0];
        switch (prefix) {
            case 's':
                return TYPES.VarChar;
            case 'd':
                return TYPES.Date;
            case 't':
                return TYPES.DateTime;
            case 'b':
                return TYPES.Bit;
            case 'i':
                return TYPES.Int;
            case 'f':
                return TYPES.Float;
        }
    },

    preventUpperCase: (key: string): boolean => {
        const dontUppercase = {
            s_transaction_id: true,
            s_delivered_transaction_id: true,
            s_files_transaction_id: true,
            s_mawb_id: true,
            s_guid: true,
            s_company_guid: true,
            s_dock_door_guid: true,
            s_warehouse_productivity_guid: true,
            s_user_id: true,
            sm_driver_photo: true,
            s_driver_photo_link: true,
            s_file_name: true,
            s_warehouse_signature_link: true,
            s_wiki: true,
            file_name: true,
            file_link: true,
            fileLink: true,
            collection_id: true,
            s_procedure: true
        };
        return (
            dontUppercase[key] === true ||
            key.includes('guid') ||
            key.includes('url') ||
            key.includes('logo')
        );
    },

    resolveParameters: (reqBody, excludeArray = []) => {
        const parametersArray = [];

        for (const key in reqBody) {
            if (excludeArray.indexOf(key) === -1) {
                let value = reqBody[key];
                const type = utils.resolveType(key);

                if (!type) {
                    continue;
                }

                if (value === '') {
                    value = null;
                }

                if (type.name === 'Date' || type.name === 'DateTime') {
                    if (
                        value !== null &&
                        value !== '' &&
                        value !== 'Invalid date' &&
                        value !== undefined
                    ) {
                        const tz = new Date().getTimezoneOffset();
                        //@ts-ignore
                        const localDate = new Date(value) + tz * 60000;
                        value = new Date(localDate);
                    } else {
                        value = null;
                    }
                } else if (type.name === 'Bit') {
                    value = JSON.parse(value);
                } else {
                    if (
                        type.name !== 'Bit' &&
                        value !== null &&
                        !utils.preventUpperCase(key)
                    ) {
                        value = value.toString().toUpperCase();
                    }
                }

                const param = {
                    name: key,
                    type,
                    value,
                };
                parametersArray.push(param);
            }
        }

        return parametersArray;
    },

    asyncProcedure: (procedure: string, paramsArray: Array<IParameter>): Promise<any> =>
        new Promise((resolve, reject) => {
            const connection = new Connection(tediousConnectionConfig);

            connection.connect(function (err) {
                if (err) {
                    console.log(err);
                    reject(err);
                }

                const data = [];

                const request = new Request(procedure, (err) => {
                    if (err) {
                        console.log(err);
                        reject(err);
                    }

                    const jsonData = utils.sqlToJson(data);

                    connection.close();

                    resolve(jsonData);
                });

                request.on('row', (row) => {
                    data.push(row);
                });

                paramsArray.map((p) =>
                    request.addParameter(p.name, p.type, p.value)
                );

                connection.callProcedure(request);
            });
        }),

    asyncQuery: <T>(query: string, single = false): Promise<any> =>
        new Promise((resolve, reject) => {
            const connection = new Connection(tediousConnectionConfig);

            connection.connect(function (err) {
                if (err) {
                    reject(err);
                }

                const data = [];

                const request = new Request(query, (err) => {
                    if (err) {
                        reject(err);
                    }

                    const jsonData = utils.sqlToJson(data);

                    connection.close();

                    if (single) {
                        if (jsonData.length > 0) {
                            resolve(jsonData[0]);
                        } else {
                            resolve(null);
                        }
                    } else {
                        resolve(jsonData);
                    }
                });

                request.on('row', (row) => {
                    data.push(row);
                });

                [].map((p) => request.addParameter(p.name, p.type, p.value));

                connection.execSql(request);
            });
        }),

    generateUpdateQueryBody: (data) => {
        let body = '';
        let i = 0;
        const { length } = Object.keys(data);

        for (const key in data) {
            const addComma = i < length - 1;
            const value = data[key] === undefined ? null : data[key];
            const parsedValue = utils.parseGenerateQueryValue(key, value);
            body += `${key} = ${parsedValue}`;
            body += `${addComma ? ',' : ''}`;
            i++;
        }

        return body;
    },

    generateWhere: (whereParams) => {
        const { length } = Object.keys(whereParams);
        let output = '';

        let i = 0;
        for (const key in whereParams) {
            const parsedValue = utils.parseGenerateQueryValue(
                key,
                whereParams[key]
            );
            output += `${key} = ${parsedValue} ${i < length - 1 ? 'AND ' : ''}`;
            i++;
        }
        return output;
    },

    parseGenerateQueryValue: (key: string, value: any, stringQuotes = true) => {
        if (typeof value === 'number') {
            return Number(value);
        } else if (typeof value === 'string' && _.get(value, 'length', 0) > 0) {
            const casedValue = utils.preventUpperCase(key)
                ? value
                : value.toUpperCase();
            if (stringQuotes) {
                return `'${casedValue}'`;
            } else {
                return `${casedValue}`;
            }
        } else if (typeof value === 'boolean') {
            return value ? 1 : 0;
        } else {
            return null;
        }
    },

    generateQuery: (table, data, returnCreated = false) => {
        const generator = (data) => {
            let string = '';
            const array = [];
            let i = 0;
            const { length } = Object.keys(data);

            for (const key in data) {
                array.push(key);
                const addComma = i < length - 1;
                const value = data[key] === undefined ? null : data[key];
                const parsedValue = utils.parseGenerateQueryValue(key, value);
                string += `${parsedValue}${addComma ? ',' : ''}`;
                i++;
            }

            return { string, array };
        };

        const { string: insertQueryData, array } = generator(data);

        let final = `INSERT INTO ${table} (${array.toString()}) VALUES (${insertQueryData})`;

        if (returnCreated) {
            final += ` SELECT TOP 1 * FROM ${table} WHERE id = SCOPE_IDENTITY()`;
        }

        return final;
    },

    generateUpdateQuery: (
        tableName,
        bodyData,
        whereData,
        returnCreated = false
    ) => {
        const body = utils.generateUpdateQueryBody(bodyData);
        const where = utils.generateWhere(whereData);
        let string = `UPDATE ${tableName} SET ${body} WHERE ${where}`;
        if (returnCreated) {
            string += ` SELECT * FROM ${tableName} WHERE ${where}`;
        }
        return string;
    },

    resolveFileType: (type: FileType): string => {
        switch (type) {
            case 'image':
                return 'png';
            case 'image/png':
                return 'png';
            case 'image/jpeg':
                return 'jpg';
            case 'image/jpg':
                return 'jpg';
            case 'application/pdf':
                return 'pdf';
            case 'application/vnd.ms-excel':
                return 'xls';
            case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
                return 'xlsx';
            case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
                return 'docx';
            case 'video':
                return 'mp4';
            case 'video/mp4':
                return 'mp4';
            case 'video/webm':
                return 'webm';
            case 'video/avi':
                return 'avi';
        }
    }
};
