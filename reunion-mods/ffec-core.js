📦
282012 /msrc/mods/core.js
✄
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// frida-builtins:/node-globals.js
var init_node_globals = __esm({
  "frida-builtins:/node-globals.js"() {
  }
});

// node_modules/frida-il2cpp-bridge/dist/index.js
function raise(message) {
  const error = new Error(message);
  error.name = "Il2CppError";
  error.stack = error.stack?.replace(/^(Il2Cpp)?Error/, "\x1B[0m\x1B[38;5;9mil2cpp\x1B[0m")?.replace(/\n    at (.+) \((.+):(.+)\)/, "\x1B[3m\x1B[2m")?.concat("\x1B[0m");
  throw error;
}
function warn(message) {
  globalThis.console.log(`\x1B[38;5;11mil2cpp\x1B[0m: ${message}`);
}
function inform(message) {
  globalThis.console.log(`\x1B[38;5;12mil2cpp\x1B[0m: ${message}`);
}
function decorate(target, decorator, descriptors = Object.getOwnPropertyDescriptors(target)) {
  for (const key in descriptors) {
    descriptors[key] = decorator(target, key, descriptors[key]);
  }
  Object.defineProperties(target, descriptors);
  return target;
}
function getter(target, key, get, decorator) {
  globalThis.Object.defineProperty(target, key, decorator?.(target, key, { get, configurable: true }) ?? { get, configurable: true });
}
function lazy(_, propertyKey, descriptor) {
  const getter2 = descriptor.get;
  if (!getter2) {
    throw new Error("@lazy can only be applied to getter accessors");
  }
  descriptor.get = function() {
    const value = getter2.call(this);
    Object.defineProperty(this, propertyKey, {
      value,
      configurable: descriptor.configurable,
      enumerable: descriptor.enumerable,
      writable: false
    });
    return value;
  };
  return descriptor;
}
function addFlippedEntries(obj) {
  return Object.keys(obj).reduce((obj2, key) => (obj2[obj2[key]] = key, obj2), obj);
}
function readNativeIterator(block) {
  const array = [];
  const iterator = Memory.alloc(Process.pointerSize);
  let handle = block(iterator);
  while (!handle.isNull()) {
    array.push(handle);
    handle = block(iterator);
  }
  return array;
}
function readNativeList(block) {
  const lengthPointer = Memory.alloc(Process.pointerSize);
  const startPointer = block(lengthPointer);
  if (startPointer.isNull()) {
    return [];
  }
  const array = new Array(lengthPointer.readInt());
  for (let i = 0; i < array.length; i++) {
    array[i] = startPointer.add(i * Process.pointerSize).readPointer();
  }
  return array;
}
function recycle(Class) {
  return new Proxy(Class, {
    cache: /* @__PURE__ */ new Map(),
    construct(Target, argArray) {
      const handle = argArray[0].toUInt32();
      if (!this.cache.has(handle)) {
        this.cache.set(handle, new Target(argArray[0]));
      }
      return this.cache.get(handle);
    }
  });
}
var __decorate, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Android, NativeStruct, UnityVersion, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2, Il2Cpp2;
var init_dist = __esm({
  "node_modules/frida-il2cpp-bridge/dist/index.js"() {
    "use strict";
    init_node_globals();
    __decorate = function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    (function(Il2Cpp3) {
      Il2Cpp3.application = {
        /**
         * Gets the data path name of the current application, e.g.
         * `/data/emulated/0/Android/data/com.example.application/files`
         * on Android.
         *
         * **This information is not guaranteed to exist.**
         *
         * ```ts
         * Il2Cpp.perform(() => {
         *     // prints /data/emulated/0/Android/data/com.example.application/files
         *     console.log(Il2Cpp.application.dataPath);
         * });
         * ```
         */
        get dataPath() {
          return unityEngineCall("get_persistentDataPath");
        },
        /**
         * Gets the identifier name of the current application, e.g.
         * `com.example.application` on Android.
         *
         * In case the identifier cannot be retrieved, the main module name is
         * returned instead, which typically is the process name.
         *
         * ```ts
         * Il2Cpp.perform(() => {
         *     // prints com.example.application
         *     console.log(Il2Cpp.application.identifier);
         * });
         * ```
         */
        get identifier() {
          return unityEngineCall("get_identifier") ?? unityEngineCall("get_bundleIdentifier") ?? Process.mainModule.name;
        },
        /**
         * Gets the version name of the current application, e.g. `4.12.8`.
         *
         * In case the version cannot be retrieved, an hash of the IL2CPP
         * module is returned instead.
         *
         * ```ts
         * Il2Cpp.perform(() => {
         *     // prints 4.12.8
         *     console.log(Il2Cpp.application.version);
         * });
         * ```
         */
        get version() {
          return unityEngineCall("get_version") ?? Il2Cpp3.module.enumerateSections().reduce((checksum, section) => {
            return [".text", "__text"].includes(section.name) ? checksum.update(ArrayBuffer.wrap(section.address, section.size)) : checksum;
          }, new Checksum("md5")).getString();
        }
      };
      getter(Il2Cpp3, "unityVersion", () => {
        try {
          const unityVersion = Il2Cpp3.$config.unityVersion ?? unityEngineCall("get_unityVersion");
          if (unityVersion != null) {
            return unityVersion;
          }
        } catch (_) {
        }
        const rangeProvider = function* () {
          yield* Il2Cpp3.module.enumerateSections().filter((_) => _.name == ".rodata" || _.name == ".rdata" || _.name == "__TEXT").map((_) => ({ base: _.address, size: _.size }));
          yield* Il2Cpp3.module.enumerateRanges("r--");
          yield* Process.enumerateRanges("r--").filter((_) => _.file != void 0 && _.file.path != Il2Cpp3.module.path);
        };
        for (const range of rangeProvider()) {
          let matches;
          try {
            matches = Memory.scanSync(range.base, range.size, "69 6c 32 63 70 70");
          } catch (_) {
            continue;
          }
          for (let { address } of matches) {
            while (address.readU8() != 0) {
              address = address.sub(1);
            }
            const match = UnityVersion.find(address.add(1).readCString());
            if (match != void 0) {
              return match;
            }
          }
        }
        raise("couldn't determine the Unity version, please specify it manually");
      }, lazy);
      function unityEngineCall(method) {
        const icallHandle = Il2Cpp3.exports.resolveInternalCall(Memory.allocUtf8String("UnityEngine.Application::" + method));
        return (icallHandle.isNull() ? Il2Cpp3.domain.tryAssembly("UnityEngine.CoreModule")?.image?.tryClass("UnityEngine.Application")?.tryMethod(method)?.invoke() : new Il2Cpp3.String(new NativeFunction(icallHandle, "pointer", [])()))?.asNullable()?.content ?? null;
      }
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      function boxed(value, type) {
        const mapping = {
          int8: "System.SByte",
          uint8: "System.Byte",
          int16: "System.Int16",
          uint16: "System.UInt16",
          int32: "System.Int32",
          uint32: "System.UInt32",
          int64: "System.Int64",
          uint64: "System.UInt64",
          char: "System.Char",
          intptr: "System.IntPtr",
          uintptr: "System.UIntPtr"
        };
        const className = typeof value == "boolean" ? "System.Boolean" : typeof value == "number" ? mapping[type ?? "int32"] : value instanceof Int64 ? "System.Int64" : value instanceof UInt64 ? "System.UInt64" : value instanceof NativePointer ? mapping[type ?? "intptr"] : raise(`Cannot create boxed primitive using value of type '${typeof value}'`);
        const object = Il2Cpp3.corlib.class(className ?? raise(`Unknown primitive type name '${type}'`)).alloc();
        (object.tryField("m_value") ?? object.tryField("_pointer") ?? raise(`Could not find primitive field in class '${className}'`)).value = value;
        return object;
      }
      Il2Cpp3.boxed = boxed;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      Il2Cpp3.$config = {
        moduleName: void 0,
        unityVersion: void 0,
        exports: void 0
      };
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      function installExceptionListener(targetThread = "current") {
        const currentThread = Il2Cpp3.exports.threadGetCurrent();
        return Interceptor.attach(Il2Cpp3.module.getExportByName("__cxa_throw"), function(args) {
          if (targetThread == "current" && !Il2Cpp3.exports.threadGetCurrent().equals(currentThread)) {
            return;
          }
          inform(new Il2Cpp3.Object(args[0].readPointer()));
        });
      }
      Il2Cpp3.installExceptionListener = installExceptionListener;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      Il2Cpp3.exports = {
        get alloc() {
          return r("il2cpp_alloc", "pointer", ["size_t"]);
        },
        get arrayGetLength() {
          return r("il2cpp_array_length", "uint32", ["pointer"]);
        },
        get arrayNew() {
          return r("il2cpp_array_new", "pointer", ["pointer", "uint32"]);
        },
        get assemblyGetImage() {
          return r("il2cpp_assembly_get_image", "pointer", ["pointer"]);
        },
        get classForEach() {
          return r("il2cpp_class_for_each", "void", ["pointer", "pointer"]);
        },
        get classFromName() {
          return r("il2cpp_class_from_name", "pointer", ["pointer", "pointer", "pointer"]);
        },
        get classFromObject() {
          return r("il2cpp_class_from_system_type", "pointer", ["pointer"]);
        },
        get classGetArrayClass() {
          return r("il2cpp_array_class_get", "pointer", ["pointer", "uint32"]);
        },
        get classGetArrayElementSize() {
          return r("il2cpp_class_array_element_size", "int", ["pointer"]);
        },
        get classGetAssemblyName() {
          return r("il2cpp_class_get_assemblyname", "pointer", ["pointer"]);
        },
        get classGetBaseType() {
          return r("il2cpp_class_enum_basetype", "pointer", ["pointer"]);
        },
        get classGetDeclaringType() {
          return r("il2cpp_class_get_declaring_type", "pointer", ["pointer"]);
        },
        get classGetElementClass() {
          return r("il2cpp_class_get_element_class", "pointer", ["pointer"]);
        },
        get classGetFieldFromName() {
          return r("il2cpp_class_get_field_from_name", "pointer", ["pointer", "pointer"]);
        },
        get classGetFields() {
          return r("il2cpp_class_get_fields", "pointer", ["pointer", "pointer"]);
        },
        get classGetFlags() {
          return r("il2cpp_class_get_flags", "int", ["pointer"]);
        },
        get classGetImage() {
          return r("il2cpp_class_get_image", "pointer", ["pointer"]);
        },
        get classGetInstanceSize() {
          return r("il2cpp_class_instance_size", "int32", ["pointer"]);
        },
        get classGetInterfaces() {
          return r("il2cpp_class_get_interfaces", "pointer", ["pointer", "pointer"]);
        },
        get classGetMethodFromName() {
          return r("il2cpp_class_get_method_from_name", "pointer", ["pointer", "pointer", "int"]);
        },
        get classGetMethods() {
          return r("il2cpp_class_get_methods", "pointer", ["pointer", "pointer"]);
        },
        get classGetName() {
          return r("il2cpp_class_get_name", "pointer", ["pointer"]);
        },
        get classGetNamespace() {
          return r("il2cpp_class_get_namespace", "pointer", ["pointer"]);
        },
        get classGetNestedClasses() {
          return r("il2cpp_class_get_nested_types", "pointer", ["pointer", "pointer"]);
        },
        get classGetParent() {
          return r("il2cpp_class_get_parent", "pointer", ["pointer"]);
        },
        get classGetStaticFieldData() {
          return r("il2cpp_class_get_static_field_data", "pointer", ["pointer"]);
        },
        get classGetValueTypeSize() {
          return r("il2cpp_class_value_size", "int32", ["pointer", "pointer"]);
        },
        get classGetType() {
          return r("il2cpp_class_get_type", "pointer", ["pointer"]);
        },
        get classHasReferences() {
          return r("il2cpp_class_has_references", "bool", ["pointer"]);
        },
        get classInitialize() {
          return r("il2cpp_runtime_class_init", "void", ["pointer"]);
        },
        get classIsAbstract() {
          return r("il2cpp_class_is_abstract", "bool", ["pointer"]);
        },
        get classIsAssignableFrom() {
          return r("il2cpp_class_is_assignable_from", "bool", ["pointer", "pointer"]);
        },
        get classIsBlittable() {
          return r("il2cpp_class_is_blittable", "bool", ["pointer"]);
        },
        get classIsEnum() {
          return r("il2cpp_class_is_enum", "bool", ["pointer"]);
        },
        get classIsGeneric() {
          return r("il2cpp_class_is_generic", "bool", ["pointer"]);
        },
        get classIsInflated() {
          return r("il2cpp_class_is_inflated", "bool", ["pointer"]);
        },
        get classIsInterface() {
          return r("il2cpp_class_is_interface", "bool", ["pointer"]);
        },
        get classIsSubclassOf() {
          return r("il2cpp_class_is_subclass_of", "bool", ["pointer", "pointer", "bool"]);
        },
        get classIsValueType() {
          return r("il2cpp_class_is_valuetype", "bool", ["pointer"]);
        },
        get domainGetAssemblyFromName() {
          return r("il2cpp_domain_assembly_open", "pointer", ["pointer", "pointer"]);
        },
        get domainGet() {
          return r("il2cpp_domain_get", "pointer", []);
        },
        get domainGetAssemblies() {
          return r("il2cpp_domain_get_assemblies", "pointer", ["pointer", "pointer"]);
        },
        get fieldGetClass() {
          return r("il2cpp_field_get_parent", "pointer", ["pointer"]);
        },
        get fieldGetFlags() {
          return r("il2cpp_field_get_flags", "int", ["pointer"]);
        },
        get fieldGetName() {
          return r("il2cpp_field_get_name", "pointer", ["pointer"]);
        },
        get fieldGetOffset() {
          return r("il2cpp_field_get_offset", "int32", ["pointer"]);
        },
        get fieldGetStaticValue() {
          return r("il2cpp_field_static_get_value", "void", ["pointer", "pointer"]);
        },
        get fieldGetType() {
          return r("il2cpp_field_get_type", "pointer", ["pointer"]);
        },
        get fieldSetStaticValue() {
          return r("il2cpp_field_static_set_value", "void", ["pointer", "pointer"]);
        },
        get free() {
          return r("il2cpp_free", "void", ["pointer"]);
        },
        get gcCollect() {
          return r("il2cpp_gc_collect", "void", ["int"]);
        },
        get gcCollectALittle() {
          return r("il2cpp_gc_collect_a_little", "void", []);
        },
        get gcDisable() {
          return r("il2cpp_gc_disable", "void", []);
        },
        get gcEnable() {
          return r("il2cpp_gc_enable", "void", []);
        },
        get gcForEachHeap() {
          return r("il2cpp_gc_foreach_heap", "void", ["pointer", "pointer"]);
        },
        get gcGetHeapSize() {
          return r("il2cpp_gc_get_heap_size", "int64", []);
        },
        get gcGetMaxTimeSlice() {
          return r("il2cpp_gc_get_max_time_slice_ns", "int64", []);
        },
        get gcGetUsedSize() {
          return r("il2cpp_gc_get_used_size", "int64", []);
        },
        get gcHandleGetTarget() {
          return r("il2cpp_gchandle_get_target", "pointer", ["uint32"]);
        },
        get gcHandleFree() {
          return r("il2cpp_gchandle_free", "void", ["uint32"]);
        },
        get gcHandleNew() {
          return r("il2cpp_gchandle_new", "uint32", ["pointer", "bool"]);
        },
        get gcHandleNewWeakRef() {
          return r("il2cpp_gchandle_new_weakref", "uint32", ["pointer", "bool"]);
        },
        get gcIsDisabled() {
          return r("il2cpp_gc_is_disabled", "bool", []);
        },
        get gcIsIncremental() {
          return r("il2cpp_gc_is_incremental", "bool", []);
        },
        get gcSetMaxTimeSlice() {
          return r("il2cpp_gc_set_max_time_slice_ns", "void", ["int64"]);
        },
        get gcStartIncrementalCollection() {
          return r("il2cpp_gc_start_incremental_collection", "void", []);
        },
        get gcStartWorld() {
          return r("il2cpp_start_gc_world", "void", []);
        },
        get gcStopWorld() {
          return r("il2cpp_stop_gc_world", "void", []);
        },
        get getCorlib() {
          return r("il2cpp_get_corlib", "pointer", []);
        },
        get imageGetAssembly() {
          return r("il2cpp_image_get_assembly", "pointer", ["pointer"]);
        },
        get imageGetClass() {
          return r("il2cpp_image_get_class", "pointer", ["pointer", "uint"]);
        },
        get imageGetClassCount() {
          return r("il2cpp_image_get_class_count", "uint32", ["pointer"]);
        },
        get imageGetName() {
          return r("il2cpp_image_get_name", "pointer", ["pointer"]);
        },
        get initialize() {
          return r("il2cpp_init", "void", ["pointer"]);
        },
        get livenessAllocateStruct() {
          return r("il2cpp_unity_liveness_allocate_struct", "pointer", ["pointer", "int", "pointer", "pointer", "pointer"]);
        },
        get livenessCalculationBegin() {
          return r("il2cpp_unity_liveness_calculation_begin", "pointer", ["pointer", "int", "pointer", "pointer", "pointer", "pointer"]);
        },
        get livenessCalculationEnd() {
          return r("il2cpp_unity_liveness_calculation_end", "void", ["pointer"]);
        },
        get livenessCalculationFromStatics() {
          return r("il2cpp_unity_liveness_calculation_from_statics", "void", ["pointer"]);
        },
        get livenessFinalize() {
          return r("il2cpp_unity_liveness_finalize", "void", ["pointer"]);
        },
        get livenessFreeStruct() {
          return r("il2cpp_unity_liveness_free_struct", "void", ["pointer"]);
        },
        get memorySnapshotCapture() {
          return r("il2cpp_capture_memory_snapshot", "pointer", []);
        },
        get memorySnapshotFree() {
          return r("il2cpp_free_captured_memory_snapshot", "void", ["pointer"]);
        },
        get memorySnapshotGetClasses() {
          return r("il2cpp_memory_snapshot_get_classes", "pointer", ["pointer", "pointer"]);
        },
        get memorySnapshotGetObjects() {
          return r("il2cpp_memory_snapshot_get_objects", "pointer", ["pointer", "pointer"]);
        },
        get methodGetClass() {
          return r("il2cpp_method_get_class", "pointer", ["pointer"]);
        },
        get methodGetFlags() {
          return r("il2cpp_method_get_flags", "uint32", ["pointer", "pointer"]);
        },
        get methodGetName() {
          return r("il2cpp_method_get_name", "pointer", ["pointer"]);
        },
        get methodGetObject() {
          return r("il2cpp_method_get_object", "pointer", ["pointer", "pointer"]);
        },
        get methodGetParameterCount() {
          return r("il2cpp_method_get_param_count", "uint8", ["pointer"]);
        },
        get methodGetParameterName() {
          return r("il2cpp_method_get_param_name", "pointer", ["pointer", "uint32"]);
        },
        get methodGetParameters() {
          return r("il2cpp_method_get_parameters", "pointer", ["pointer", "pointer"]);
        },
        get methodGetParameterType() {
          return r("il2cpp_method_get_param", "pointer", ["pointer", "uint32"]);
        },
        get methodGetReturnType() {
          return r("il2cpp_method_get_return_type", "pointer", ["pointer"]);
        },
        get methodIsGeneric() {
          return r("il2cpp_method_is_generic", "bool", ["pointer"]);
        },
        get methodIsInflated() {
          return r("il2cpp_method_is_inflated", "bool", ["pointer"]);
        },
        get methodIsInstance() {
          return r("il2cpp_method_is_instance", "bool", ["pointer"]);
        },
        get monitorEnter() {
          return r("il2cpp_monitor_enter", "void", ["pointer"]);
        },
        get monitorExit() {
          return r("il2cpp_monitor_exit", "void", ["pointer"]);
        },
        get monitorPulse() {
          return r("il2cpp_monitor_pulse", "void", ["pointer"]);
        },
        get monitorPulseAll() {
          return r("il2cpp_monitor_pulse_all", "void", ["pointer"]);
        },
        get monitorTryEnter() {
          return r("il2cpp_monitor_try_enter", "bool", ["pointer", "uint32"]);
        },
        get monitorTryWait() {
          return r("il2cpp_monitor_try_wait", "bool", ["pointer", "uint32"]);
        },
        get monitorWait() {
          return r("il2cpp_monitor_wait", "void", ["pointer"]);
        },
        get objectGetClass() {
          return r("il2cpp_object_get_class", "pointer", ["pointer"]);
        },
        get objectGetVirtualMethod() {
          return r("il2cpp_object_get_virtual_method", "pointer", ["pointer", "pointer"]);
        },
        get objectInitialize() {
          return r("il2cpp_runtime_object_init_exception", "void", ["pointer", "pointer"]);
        },
        get objectNew() {
          return r("il2cpp_object_new", "pointer", ["pointer"]);
        },
        get objectGetSize() {
          return r("il2cpp_object_get_size", "uint32", ["pointer"]);
        },
        get objectUnbox() {
          return r("il2cpp_object_unbox", "pointer", ["pointer"]);
        },
        get resolveInternalCall() {
          return r("il2cpp_resolve_icall", "pointer", ["pointer"]);
        },
        get stringGetChars() {
          return r("il2cpp_string_chars", "pointer", ["pointer"]);
        },
        get stringGetLength() {
          return r("il2cpp_string_length", "int32", ["pointer"]);
        },
        get stringNew() {
          return r("il2cpp_string_new", "pointer", ["pointer"]);
        },
        get valueTypeBox() {
          return r("il2cpp_value_box", "pointer", ["pointer", "pointer"]);
        },
        get threadAttach() {
          return r("il2cpp_thread_attach", "pointer", ["pointer"]);
        },
        get threadDetach() {
          return r("il2cpp_thread_detach", "void", ["pointer"]);
        },
        get threadGetAttachedThreads() {
          return r("il2cpp_thread_get_all_attached_threads", "pointer", ["pointer"]);
        },
        get threadGetCurrent() {
          return r("il2cpp_thread_current", "pointer", []);
        },
        get threadIsVm() {
          return r("il2cpp_is_vm_thread", "bool", ["pointer"]);
        },
        get typeEquals() {
          return r("il2cpp_type_equals", "bool", ["pointer", "pointer"]);
        },
        get typeGetClass() {
          return r("il2cpp_class_from_type", "pointer", ["pointer"]);
        },
        get typeGetName() {
          return r("il2cpp_type_get_name", "pointer", ["pointer"]);
        },
        get typeGetObject() {
          return r("il2cpp_type_get_object", "pointer", ["pointer"]);
        },
        get typeGetTypeEnum() {
          return r("il2cpp_type_get_type", "int", ["pointer"]);
        }
      };
      decorate(Il2Cpp3.exports, lazy);
      getter(Il2Cpp3, "memorySnapshotExports", () => new CModule("#include <stdint.h>\n#include <string.h>\n\ntypedef struct Il2CppManagedMemorySnapshot Il2CppManagedMemorySnapshot;\ntypedef struct Il2CppMetadataType Il2CppMetadataType;\n\nstruct Il2CppManagedMemorySnapshot\n{\n  struct Il2CppManagedHeap\n  {\n    uint32_t section_count;\n    void * sections;\n  } heap;\n  struct Il2CppStacks\n  {\n    uint32_t stack_count;\n    void * stacks;\n  } stacks;\n  struct Il2CppMetadataSnapshot\n  {\n    uint32_t type_count;\n    Il2CppMetadataType * types;\n  } metadata_snapshot;\n  struct Il2CppGCHandles\n  {\n    uint32_t tracked_object_count;\n    void ** pointers_to_objects;\n  } gc_handles;\n  struct Il2CppRuntimeInformation\n  {\n    uint32_t pointer_size;\n    uint32_t object_header_size;\n    uint32_t array_header_size;\n    uint32_t array_bounds_offset_in_header;\n    uint32_t array_size_offset_in_header;\n    uint32_t allocation_granularity;\n  } runtime_information;\n  void * additional_user_information;\n};\n\nstruct Il2CppMetadataType\n{\n  uint32_t flags;\n  void * fields;\n  uint32_t field_count;\n  uint32_t statics_size;\n  uint8_t * statics;\n  uint32_t base_or_element_type_index;\n  char * name;\n  const char * assembly_name;\n  uint64_t type_info_address;\n  uint32_t size;\n};\n\nuintptr_t\nil2cpp_memory_snapshot_get_classes (\n    const Il2CppManagedMemorySnapshot * snapshot, Il2CppMetadataType ** iter)\n{\n  const int zero = 0;\n  const void * null = 0;\n\n  if (iter != NULL && snapshot->metadata_snapshot.type_count > zero)\n  {\n    if (*iter == null)\n    {\n      *iter = snapshot->metadata_snapshot.types;\n      return (uintptr_t) (*iter)->type_info_address;\n    }\n    else\n    {\n      Il2CppMetadataType * metadata_type = *iter + 1;\n\n      if (metadata_type < snapshot->metadata_snapshot.types +\n                              snapshot->metadata_snapshot.type_count)\n      {\n        *iter = metadata_type;\n        return (uintptr_t) (*iter)->type_info_address;\n      }\n    }\n  }\n  return 0;\n}\n\nvoid **\nil2cpp_memory_snapshot_get_objects (\n    const Il2CppManagedMemorySnapshot * snapshot, uint32_t * size)\n{\n  *size = snapshot->gc_handles.tracked_object_count;\n  return snapshot->gc_handles.pointers_to_objects;\n}\n"), lazy);
      function r(exportName, retType, argTypes) {
        const handle = Il2Cpp3.$config.exports?.[exportName]?.() ?? Il2Cpp3.module.findExportByName(exportName) ?? Il2Cpp3.memorySnapshotExports[exportName];
        const target = new NativeFunction(handle ?? NULL, retType, argTypes);
        return target.isNull() ? new Proxy(target, {
          get(value, name) {
            const property = value[name];
            return typeof property === "function" ? property.bind(value) : property;
          },
          apply() {
            if (handle == null) {
              raise(`couldn't resolve export ${exportName}`);
            } else if (handle.isNull()) {
              raise(`export ${exportName} points to NULL IL2CPP library has likely been stripped, obfuscated, or customized`);
            }
          }
        }) : target;
      }
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      function is(klass) {
        return (element) => {
          if (element instanceof Il2Cpp3.Class) {
            return klass.isAssignableFrom(element);
          } else {
            return klass.isAssignableFrom(element.class);
          }
        };
      }
      Il2Cpp3.is = is;
      function isExactly(klass) {
        return (element) => {
          if (element instanceof Il2Cpp3.Class) {
            return element.equals(klass);
          } else {
            return element.class.equals(klass);
          }
        };
      }
      Il2Cpp3.isExactly = isExactly;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      Il2Cpp3.gc = {
        /**
         * Gets the allocated heap sections managed by IL2CPP.
         */
        get heapSections() {
          const ranges = [];
          Il2Cpp3.exports.gcForEachHeap(new NativeCallback((data, _) => {
            ranges.push({
              base: data.readPointer(),
              size: data.add(Process.pointerSize).readU32()
            });
          }, "void", ["pointer", "pointer"]), NULL);
          return ranges;
        },
        /**
         * Gets the heap size in bytes.
         */
        get heapSize() {
          return Il2Cpp3.exports.gcGetHeapSize();
        },
        /**
         * Determines whether the garbage collector is enabled.
         */
        get isEnabled() {
          return !Il2Cpp3.exports.gcIsDisabled();
        },
        /**
         * Determines whether the garbage collector is incremental
         * ([source](https://docs.unity3d.com/Manual/performance-incremental-garbage-collection.html)).
         */
        get isIncremental() {
          return !!Il2Cpp3.exports.gcIsIncremental();
        },
        /**
         * Gets the number of nanoseconds the garbage collector can spend in a
         * collection step.
         */
        get maxTimeSlice() {
          return Il2Cpp3.exports.gcGetMaxTimeSlice();
        },
        /**
         * Gets the used heap size in bytes.
         */
        get usedHeapSize() {
          return Il2Cpp3.exports.gcGetUsedSize();
        },
        /**
         * Enables or disables the garbage collector.
         */
        set isEnabled(value) {
          value ? Il2Cpp3.exports.gcEnable() : Il2Cpp3.exports.gcDisable();
        },
        /**
         *  Sets the number of nanoseconds the garbage collector can spend in
         * a collection step.
         */
        set maxTimeSlice(nanoseconds) {
          Il2Cpp3.exports.gcSetMaxTimeSlice(nanoseconds);
        },
        /**
         * Returns the heap allocated objects of the specified class. \
         * This variant reads GC descriptors.
         */
        choose(klass) {
          const matches = [];
          const callback = (objects, size) => {
            for (let i = 0; i < size; i++) {
              matches.push(new Il2Cpp3.Object(objects.add(i * Process.pointerSize).readPointer()));
            }
          };
          const chooseCallback = new NativeCallback(callback, "void", ["pointer", "int", "pointer"]);
          if (!Il2Cpp3.exports.livenessCalculationBegin.isNull()) {
            const onWorld = new NativeCallback(() => {
            }, "void", []);
            const state = Il2Cpp3.exports.livenessCalculationBegin(klass, 0, chooseCallback, NULL, onWorld, onWorld);
            Il2Cpp3.exports.livenessCalculationFromStatics(state);
            Il2Cpp3.exports.livenessCalculationEnd(state);
          } else {
            const realloc = (handle, size) => {
              if (!handle.isNull() && size.compare(0) == 0) {
                Il2Cpp3.free(handle);
                return NULL;
              } else {
                return Il2Cpp3.alloc(size);
              }
            };
            const reallocCallback = new NativeCallback(realloc, "pointer", ["pointer", "size_t", "pointer"]);
            this.stopWorld();
            const state = Il2Cpp3.exports.livenessAllocateStruct(klass, 0, chooseCallback, NULL, reallocCallback);
            Il2Cpp3.exports.livenessCalculationFromStatics(state);
            Il2Cpp3.exports.livenessFinalize(state);
            this.startWorld();
            Il2Cpp3.exports.livenessFreeStruct(state);
          }
          return matches;
        },
        /**
         * Forces a garbage collection of the specified generation.
         */
        collect(generation) {
          Il2Cpp3.exports.gcCollect(generation < 0 ? 0 : generation > 2 ? 2 : generation);
        },
        /**
         * Forces a garbage collection.
         */
        collectALittle() {
          Il2Cpp3.exports.gcCollectALittle();
        },
        /**
         *  Resumes all the previously stopped threads.
         */
        startWorld() {
          return Il2Cpp3.exports.gcStartWorld();
        },
        /**
         * Performs an incremental garbage collection.
         */
        startIncrementalCollection() {
          return Il2Cpp3.exports.gcStartIncrementalCollection();
        },
        /**
         * Stops all threads which may access the garbage collected heap, other
         * than the caller.
         */
        stopWorld() {
          return Il2Cpp3.exports.gcStopWorld();
        }
      };
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Android2) {
      getter(Android2, "apiLevel", () => {
        const value = getProperty("ro.build.version.sdk");
        return value ? parseInt(value) : null;
      }, lazy);
      function getProperty(name) {
        const handle = Process.findModuleByName("libc.so")?.findExportByName("__system_property_get");
        if (handle) {
          const __system_property_get = new NativeFunction(handle, "void", ["pointer", "pointer"]);
          const value = Memory.alloc(92).writePointer(NULL);
          __system_property_get(Memory.allocUtf8String(name), value);
          return value.readCString() ?? void 0;
        }
      }
    })(Android || (Android = {}));
    NativeStruct = class {
      handle;
      constructor(handleOrWrapper) {
        if (handleOrWrapper instanceof NativePointer) {
          this.handle = handleOrWrapper;
        } else {
          this.handle = handleOrWrapper.handle;
        }
      }
      equals(other) {
        return this.handle.equals(other.handle);
      }
      isNull() {
        return this.handle.isNull();
      }
      asNullable() {
        return this.isNull() ? null : this;
      }
    };
    NativePointer.prototype.offsetOf = function(condition, depth) {
      depth ??= 512;
      for (let i = 0; depth > 0 ? i < depth : i < -depth; i++) {
        if (condition(depth > 0 ? this.add(i) : this.sub(i))) {
          return i;
        }
      }
      return null;
    };
    (function(UnityVersion2) {
      const pattern = /(6\d{3}|20\d{2}|\d)\.(\d)\.(\d{1,2})(?:[abcfp]|rc){0,2}\d?/;
      function find(string) {
        return string?.match(pattern)?.[0];
      }
      UnityVersion2.find = find;
      function gte(a, b) {
        return compare(a, b) >= 0;
      }
      UnityVersion2.gte = gte;
      function lt(a, b) {
        return compare(a, b) < 0;
      }
      UnityVersion2.lt = lt;
      function compare(a, b) {
        const aMatches = a.match(pattern);
        const bMatches = b.match(pattern);
        for (let i = 1; i <= 3; i++) {
          const a2 = Number(aMatches?.[i] ?? -1);
          const b2 = Number(bMatches?.[i] ?? -1);
          if (a2 > b2)
            return 1;
          else if (a2 < b2)
            return -1;
        }
        return 0;
      }
    })(UnityVersion || (UnityVersion = {}));
    (function(Il2Cpp3) {
      function alloc(size = Process.pointerSize) {
        return Il2Cpp3.exports.alloc(size);
      }
      Il2Cpp3.alloc = alloc;
      function free(pointer) {
        return Il2Cpp3.exports.free(pointer);
      }
      Il2Cpp3.free = free;
      function read(pointer, type) {
        switch (type.enumValue) {
          case Il2Cpp3.Type.Enum.BOOLEAN:
            return !!pointer.readS8();
          case Il2Cpp3.Type.Enum.BYTE:
            return pointer.readS8();
          case Il2Cpp3.Type.Enum.UBYTE:
            return pointer.readU8();
          case Il2Cpp3.Type.Enum.SHORT:
            return pointer.readS16();
          case Il2Cpp3.Type.Enum.USHORT:
            return pointer.readU16();
          case Il2Cpp3.Type.Enum.INT:
            return pointer.readS32();
          case Il2Cpp3.Type.Enum.UINT:
            return pointer.readU32();
          case Il2Cpp3.Type.Enum.CHAR:
            return pointer.readU16();
          case Il2Cpp3.Type.Enum.LONG:
            return pointer.readS64();
          case Il2Cpp3.Type.Enum.ULONG:
            return pointer.readU64();
          case Il2Cpp3.Type.Enum.FLOAT:
            return pointer.readFloat();
          case Il2Cpp3.Type.Enum.DOUBLE:
            return pointer.readDouble();
          case Il2Cpp3.Type.Enum.NINT:
          case Il2Cpp3.Type.Enum.NUINT:
            return pointer.readPointer();
          case Il2Cpp3.Type.Enum.POINTER:
            return new Il2Cpp3.Pointer(pointer.readPointer(), type.class.baseType);
          case Il2Cpp3.Type.Enum.VALUE_TYPE:
            return new Il2Cpp3.ValueType(pointer, type);
          case Il2Cpp3.Type.Enum.OBJECT:
          case Il2Cpp3.Type.Enum.CLASS:
            return new Il2Cpp3.Object(pointer.readPointer());
          case Il2Cpp3.Type.Enum.GENERIC_INSTANCE:
            return type.class.isValueType ? new Il2Cpp3.ValueType(pointer, type) : new Il2Cpp3.Object(pointer.readPointer());
          case Il2Cpp3.Type.Enum.STRING:
            return new Il2Cpp3.String(pointer.readPointer());
          case Il2Cpp3.Type.Enum.ARRAY:
          case Il2Cpp3.Type.Enum.NARRAY:
            return new Il2Cpp3.Array(pointer.readPointer());
        }
        raise(`couldn't read the value from ${pointer} using an unhandled or unknown type ${type.name} (${type.enumValue}), please file an issue`);
      }
      Il2Cpp3.read = read;
      function write(pointer, value, type) {
        switch (type.enumValue) {
          case Il2Cpp3.Type.Enum.BOOLEAN:
            return pointer.writeS8(+value);
          case Il2Cpp3.Type.Enum.BYTE:
            return pointer.writeS8(value);
          case Il2Cpp3.Type.Enum.UBYTE:
            return pointer.writeU8(value);
          case Il2Cpp3.Type.Enum.SHORT:
            return pointer.writeS16(value);
          case Il2Cpp3.Type.Enum.USHORT:
            return pointer.writeU16(value);
          case Il2Cpp3.Type.Enum.INT:
            return pointer.writeS32(value);
          case Il2Cpp3.Type.Enum.UINT:
            return pointer.writeU32(value);
          case Il2Cpp3.Type.Enum.CHAR:
            return pointer.writeU16(value);
          case Il2Cpp3.Type.Enum.LONG:
            return pointer.writeS64(value);
          case Il2Cpp3.Type.Enum.ULONG:
            return pointer.writeU64(value);
          case Il2Cpp3.Type.Enum.FLOAT:
            return pointer.writeFloat(value);
          case Il2Cpp3.Type.Enum.DOUBLE:
            return pointer.writeDouble(value);
          case Il2Cpp3.Type.Enum.NINT:
          case Il2Cpp3.Type.Enum.NUINT:
          case Il2Cpp3.Type.Enum.POINTER:
          case Il2Cpp3.Type.Enum.STRING:
          case Il2Cpp3.Type.Enum.ARRAY:
          case Il2Cpp3.Type.Enum.NARRAY:
            return pointer.writePointer(value);
          case Il2Cpp3.Type.Enum.VALUE_TYPE:
            return Memory.copy(pointer, value, type.class.valueTypeSize), pointer;
          case Il2Cpp3.Type.Enum.OBJECT:
          case Il2Cpp3.Type.Enum.CLASS:
          case Il2Cpp3.Type.Enum.GENERIC_INSTANCE:
            return value instanceof Il2Cpp3.ValueType ? (Memory.copy(pointer, value, type.class.valueTypeSize), pointer) : pointer.writePointer(value);
        }
        raise(`couldn't write value ${value} to ${pointer} using an unhandled or unknown type ${type.name} (${type.enumValue}), please file an issue`);
      }
      Il2Cpp3.write = write;
      function fromFridaValue(value, type) {
        if (globalThis.Array.isArray(value)) {
          const handle = Memory.alloc(type.class.valueTypeSize);
          const fields = type.class.fields.filter((_) => !_.isStatic);
          for (let i = 0; i < fields.length; i++) {
            const convertedValue = fromFridaValue(value[i], fields[i].type);
            write(handle.add(fields[i].offset).sub(Il2Cpp3.Object.headerSize), convertedValue, fields[i].type);
          }
          return new Il2Cpp3.ValueType(handle, type);
        } else if (value instanceof NativePointer) {
          if (type.isByReference) {
            return new Il2Cpp3.Reference(value, type);
          }
          switch (type.enumValue) {
            case Il2Cpp3.Type.Enum.POINTER:
              return new Il2Cpp3.Pointer(value, type.class.baseType);
            case Il2Cpp3.Type.Enum.STRING:
              return new Il2Cpp3.String(value);
            case Il2Cpp3.Type.Enum.CLASS:
            case Il2Cpp3.Type.Enum.GENERIC_INSTANCE:
            case Il2Cpp3.Type.Enum.OBJECT:
              return new Il2Cpp3.Object(value);
            case Il2Cpp3.Type.Enum.ARRAY:
            case Il2Cpp3.Type.Enum.NARRAY:
              return new Il2Cpp3.Array(value);
            default:
              return value;
          }
        } else if (type.enumValue == Il2Cpp3.Type.Enum.BOOLEAN) {
          return !!value;
        } else if (type.enumValue == Il2Cpp3.Type.Enum.VALUE_TYPE && type.class.isEnum) {
          return fromFridaValue([value], type);
        } else {
          return value;
        }
      }
      Il2Cpp3.fromFridaValue = fromFridaValue;
      function toFridaValue(value) {
        if (typeof value == "boolean") {
          return +value;
        } else if (value instanceof Il2Cpp3.ValueType) {
          if (value.type.class.isEnum) {
            return value.field("value__").value;
          } else {
            const _ = value.type.class.fields.filter((_2) => !_2.isStatic).map((_2) => toFridaValue(_2.bind(value).value));
            return _.length == 0 ? [0] : _;
          }
        } else {
          return value;
        }
      }
      Il2Cpp3.toFridaValue = toFridaValue;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      getter(Il2Cpp3, "module", () => {
        return tryModule() ?? raise("Could not find IL2CPP module");
      });
      async function initialize(blocking = false) {
        const module = tryModule() ?? await new Promise((resolve) => {
          const [moduleName, fallbackModuleName] = getExpectedModuleNames();
          const timeout = setTimeout(() => {
            warn(`after 10 seconds, IL2CPP module '${moduleName}' has not been loaded yet, is the app running?`);
          }, 1e4);
          const moduleObserver = Process.attachModuleObserver({
            onAdded(module2) {
              if (module2.name == moduleName || fallbackModuleName && module2.name == fallbackModuleName) {
                clearTimeout(timeout);
                setImmediate(() => {
                  resolve(module2);
                  moduleObserver.detach();
                });
              }
            }
          });
        });
        Reflect.defineProperty(Il2Cpp3, "module", { value: module });
        if (Il2Cpp3.exports.getCorlib().isNull()) {
          return await new Promise((resolve) => {
            const timeout = setTimeout(() => {
              if (!Il2Cpp3.exports.getCorlib().isNull()) {
                warn(`resuming execution despite IL2CPP initialization not being captured in time, please open an issue as this is suboptimal`);
                interceptor.detach();
                resolve(false);
              }
            }, 1e3);
            const interceptor = Interceptor.attach(Il2Cpp3.exports.initialize, {
              onEnter() {
                clearTimeout(timeout);
              },
              onLeave() {
                interceptor.detach();
                blocking ? resolve(true) : setImmediate(() => resolve(false));
              }
            });
          });
        }
        return false;
      }
      Il2Cpp3.initialize = initialize;
      function tryModule() {
        const [moduleName, fallback] = getExpectedModuleNames();
        return Process.findModuleByName(moduleName) ?? Process.findModuleByName(fallback ?? moduleName) ?? (Process.platform == "darwin" ? Process.findModuleByAddress(DebugSymbol.fromName("il2cpp_init").address) : void 0) ?? void 0;
      }
      function getExpectedModuleNames() {
        if (Il2Cpp3.$config.moduleName) {
          return [Il2Cpp3.$config.moduleName];
        }
        switch (Process.platform) {
          case "linux":
            return [Android.apiLevel ? "libil2cpp.so" : "GameAssembly.so"];
          case "windows":
            return ["GameAssembly.dll"];
          case "darwin":
            return ["UnityFramework", "GameAssembly.dylib"];
        }
        raise(`${Process.platform} is not supported yet`);
      }
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      function nullable(valueOrNull, klass) {
        const actualClass = typeof valueOrNull == "boolean" ? Il2Cpp3.corlib.class("System.Boolean") : typeof valueOrNull == "number" ? klass ?? Il2Cpp3.corlib.class("System.Int32") : valueOrNull instanceof Int64 ? Il2Cpp3.corlib.class("System.Int64") : valueOrNull instanceof UInt64 ? Il2Cpp3.corlib.class("System.UInt64") : valueOrNull instanceof NativePointer ? klass ?? Il2Cpp3.corlib.class("System.IntPtr") : valueOrNull instanceof Il2Cpp3.ValueType ? valueOrNull.type.class : klass ?? raise(`A class must be specified when constructing a nullable for value '${valueOrNull}'`);
        if (actualClass.isValueType == false) {
          raise(`Cannot create nullable value type out of a reference type '${actualClass.type.name}'`);
        }
        const inflatedClass = Il2Cpp3.corlib.class("System.Nullable`1").inflate(actualClass);
        const struct = new Il2Cpp3.ValueType(Memory.alloc(inflatedClass.valueTypeSize), inflatedClass.type);
        (struct.tryField("hasValue") ?? struct.field("has_value")).value = valueOrNull != null;
        if (valueOrNull != null) {
          struct.field("value").value = valueOrNull;
        }
        return struct;
      }
      Il2Cpp3.nullable = nullable;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      async function perform(block, flag = "bind") {
        let attachedThread = null;
        try {
          const isInMainThread = await Il2Cpp3.initialize(flag == "main");
          if (flag == "main" && !isInMainThread) {
            return perform(() => Il2Cpp3.mainThread.schedule(block), "free");
          }
          if (Il2Cpp3.currentThread == null) {
            attachedThread = Il2Cpp3.domain.attach();
          }
          const result = block();
          return result instanceof Promise ? await result : result;
        } catch (error) {
          Script.nextTick((_) => {
            throw _;
          }, error);
          return Promise.reject(error);
        } finally {
          if (flag == "free" && attachedThread != null) {
            attachedThread.detach();
          }
        }
      }
      Il2Cpp3.perform = perform;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Tracer {
        /** @internal */
        #state = {
          depth: 0,
          buffer: [],
          history: /* @__PURE__ */ new Set(),
          flush: () => {
            if (this.#state.depth == 0) {
              const message = `
${this.#state.buffer.join("\n")}
`;
              if (this.#verbose) {
                inform(message);
              } else {
                const hash = Checksum.compute("md5", message);
                if (!this.#state.history.has(hash)) {
                  this.#state.history.add(hash);
                  inform(message);
                }
              }
              this.#state.buffer.length = 0;
            }
          }
        };
        /** @internal */
        #threadId = Il2Cpp3.mainThread.id;
        /** @internal */
        #verbose = false;
        /** @internal */
        #applier;
        /** @internal */
        #targets = [];
        /** @internal */
        #domain;
        /** @internal */
        #assemblies;
        /** @internal */
        #classes;
        /** @internal */
        #methods;
        /** @internal */
        #assemblyFilter;
        /** @internal */
        #classFilter;
        /** @internal */
        #methodFilter;
        /** @internal */
        #parameterFilter;
        constructor(applier) {
          this.#applier = applier;
        }
        /** */
        thread(thread) {
          this.#threadId = thread.id;
          return this;
        }
        /** Determines whether print duplicate logs. */
        verbose(value) {
          this.#verbose = value;
          return this;
        }
        /** Sets the application domain as the place where to find the target methods. */
        domain() {
          this.#domain = Il2Cpp3.domain;
          return this;
        }
        /** Sets the passed `assemblies` as the place where to find the target methods. */
        assemblies(...assemblies) {
          this.#assemblies = assemblies;
          return this;
        }
        /** Sets the passed `classes` as the place where to find the target methods. */
        classes(...classes) {
          this.#classes = classes;
          return this;
        }
        /** Sets the passed `methods` as the target methods. */
        methods(...methods) {
          this.#methods = methods;
          return this;
        }
        /** Filters the assemblies where to find the target methods. */
        filterAssemblies(filter) {
          this.#assemblyFilter = filter;
          return this;
        }
        /** Filters the classes where to find the target methods. */
        filterClasses(filter) {
          this.#classFilter = filter;
          return this;
        }
        /** Filters the target methods. */
        filterMethods(filter) {
          this.#methodFilter = filter;
          return this;
        }
        /** Filters the target methods. */
        filterParameters(filter) {
          this.#parameterFilter = filter;
          return this;
        }
        /** Commits the current changes by finding the target methods. */
        and() {
          const filterMethod = (method) => {
            if (this.#parameterFilter == void 0) {
              this.#targets.push(method);
              return;
            }
            for (const parameter of method.parameters) {
              if (this.#parameterFilter(parameter)) {
                this.#targets.push(method);
                break;
              }
            }
          };
          const filterMethods = (values) => {
            for (const method of values) {
              filterMethod(method);
            }
          };
          const filterClass = (klass) => {
            if (this.#methodFilter == void 0) {
              filterMethods(klass.methods);
              return;
            }
            for (const method of klass.methods) {
              if (this.#methodFilter(method)) {
                filterMethod(method);
              }
            }
          };
          const filterClasses = (values) => {
            for (const klass of values) {
              filterClass(klass);
            }
          };
          const filterAssembly = (assembly) => {
            if (this.#classFilter == void 0) {
              filterClasses(assembly.image.classes);
              return;
            }
            for (const klass of assembly.image.classes) {
              if (this.#classFilter(klass)) {
                filterClass(klass);
              }
            }
          };
          const filterAssemblies = (assemblies) => {
            for (const assembly of assemblies) {
              filterAssembly(assembly);
            }
          };
          const filterDomain = (domain) => {
            if (this.#assemblyFilter == void 0) {
              filterAssemblies(domain.assemblies);
              return;
            }
            for (const assembly of domain.assemblies) {
              if (this.#assemblyFilter(assembly)) {
                filterAssembly(assembly);
              }
            }
          };
          this.#methods ? filterMethods(this.#methods) : this.#classes ? filterClasses(this.#classes) : this.#assemblies ? filterAssemblies(this.#assemblies) : this.#domain ? filterDomain(this.#domain) : void 0;
          this.#assemblies = void 0;
          this.#classes = void 0;
          this.#methods = void 0;
          this.#assemblyFilter = void 0;
          this.#classFilter = void 0;
          this.#methodFilter = void 0;
          this.#parameterFilter = void 0;
          return this;
        }
        /** Starts tracing. */
        attach() {
          for (const target of this.#targets) {
            if (!target.virtualAddress.isNull()) {
              try {
                this.#applier(target, this.#state, this.#threadId);
              } catch (e) {
                switch (e.message) {
                  case /unable to intercept function at \w+; please file a bug/.exec(e.message)?.input:
                  case "already replaced this function":
                    break;
                  default:
                    throw e;
                }
              }
            }
          }
        }
      }
      Il2Cpp3.Tracer = Tracer;
      function trace(parameters = false) {
        const applier = () => (method, state, threadId) => {
          const paddedVirtualAddress = method.relativeVirtualAddress.toString(16).padStart(8, "0");
          Interceptor.attach(method.virtualAddress, {
            onEnter() {
              if (this.threadId == threadId) {
                state.buffer.push(`\x1B[2m0x${paddedVirtualAddress}\x1B[0m ${`\u2502 `.repeat(state.depth++)}\u250C\u2500\x1B[35m${method.class.type.name}::\x1B[1m${method.name}\x1B[0m\x1B[0m`);
              }
            },
            onLeave() {
              if (this.threadId == threadId) {
                state.buffer.push(`\x1B[2m0x${paddedVirtualAddress}\x1B[0m ${`\u2502 `.repeat(--state.depth)}\u2514\u2500\x1B[33m${method.class.type.name}::\x1B[1m${method.name}\x1B[0m\x1B[0m`);
                state.flush();
              }
            }
          });
        };
        const applierWithParameters = () => (method, state, threadId) => {
          const paddedVirtualAddress = method.relativeVirtualAddress.toString(16).padStart(8, "0");
          const parameterStartIndex = +method.nativeSignatureHasInstanceSlot;
          const callback = function(...args) {
            if (this.threadId == threadId) {
              const thisParameter = method.isStatic ? void 0 : new Il2Cpp3.Parameter("this", -1, method.class.type);
              const parameters2 = thisParameter ? [thisParameter].concat(method.parameters) : method.parameters;
              state.buffer.push(`\x1B[2m0x${paddedVirtualAddress}\x1B[0m ${`\u2502 `.repeat(state.depth++)}\u250C\u2500\x1B[35m${method.class.type.name}::\x1B[1m${method.name}\x1B[0m\x1B[0m(${parameters2.map((e) => `\x1B[32m${e.name}\x1B[0m = \x1B[31m${Il2Cpp3.fromFridaValue(args[e.position + parameterStartIndex], e.type)}\x1B[0m`).join(", ")})`);
            }
            const returnValue = method.nativeFunction(...args);
            if (this.threadId == threadId) {
              state.buffer.push(`\x1B[2m0x${paddedVirtualAddress}\x1B[0m ${`\u2502 `.repeat(--state.depth)}\u2514\u2500\x1B[33m${method.class.type.name}::\x1B[1m${method.name}\x1B[0m\x1B[0m${returnValue == void 0 ? "" : ` = \x1B[36m${Il2Cpp3.fromFridaValue(returnValue, method.returnType)}`}\x1B[0m`);
              state.flush();
            }
            return returnValue;
          };
          method.revert();
          const nativeCallback = new NativeCallback(callback, method.returnType.fridaAlias, method.fridaSignature);
          Interceptor.replace(method.virtualAddress, nativeCallback);
        };
        return new Il2Cpp3.Tracer(parameters ? applierWithParameters() : applier());
      }
      Il2Cpp3.trace = trace;
      function backtrace(mode) {
        const methods = Il2Cpp3.domain.assemblies.flatMap((_) => _.image.classes.flatMap((_2) => _2.methods.filter((_3) => !_3.virtualAddress.isNull()))).sort((_, __) => _.virtualAddress.compare(__.virtualAddress));
        const searchInsert = (target) => {
          let left = 0;
          let right = methods.length - 1;
          while (left <= right) {
            const pivot = Math.floor((left + right) / 2);
            const comparison = methods[pivot].virtualAddress.compare(target);
            if (comparison == 0) {
              return methods[pivot];
            } else if (comparison > 0) {
              right = pivot - 1;
            } else {
              left = pivot + 1;
            }
          }
          return methods[right];
        };
        const applier = () => (method, state, threadId) => {
          Interceptor.attach(method.virtualAddress, function() {
            if (this.threadId == threadId) {
              const handles = globalThis.Thread.backtrace(this.context, mode);
              handles.unshift(method.virtualAddress);
              for (const handle of handles) {
                if (handle.compare(Il2Cpp3.module.base) > 0 && handle.compare(Il2Cpp3.module.base.add(Il2Cpp3.module.size)) < 0) {
                  const method2 = searchInsert(handle);
                  if (method2) {
                    const offset = handle.sub(method2.virtualAddress);
                    if (offset.compare(4095) < 0) {
                      state.buffer.push(`\x1B[2m0x${method2.relativeVirtualAddress.toString(16).padStart(8, "0")}\x1B[0m\x1B[2m+0x${offset.toString(16).padStart(3, `0`)}\x1B[0m ${method2.class.type.name}::\x1B[1m${method2.name}\x1B[0m`);
                    }
                  }
                }
              }
              state.flush();
            }
          });
        };
        return new Il2Cpp3.Tracer(applier());
      }
      Il2Cpp3.backtrace = backtrace;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Array2 extends NativeStruct {
        /** Gets the Il2CppArray struct size, possibly equal to `Process.pointerSize * 4`. */
        static get headerSize() {
          return Il2Cpp3.corlib.class("System.Array").instanceSize;
        }
        /** @internal Gets a pointer to the first element of the current array. */
        get elements() {
          const array2 = Il2Cpp3.string("vfsfitvnm").object.method("ToCharArray", 0).invoke();
          const offset = Memory.scanSync(array2.handle, 255, "76 00 66 00 73 00 66 00 69 00 74 00 76 00 6e 00 6d 00")[0]?.address?.sub(array2.handle) ?? raise("couldn't find the elements offset in the native array struct");
          getter(Il2Cpp3.Array.prototype, "elements", function() {
            return new Il2Cpp3.Pointer(this.handle.add(offset), this.elementType);
          }, lazy);
          return this.elements;
        }
        /** Gets the size of the object encompassed by the current array. */
        get elementSize() {
          return this.elementType.class.arrayElementSize;
        }
        /** Gets the type of the object encompassed by the current array. */
        get elementType() {
          return this.object.class.type.class.baseType;
        }
        /** Gets the total number of elements in all the dimensions of the current array. */
        get length() {
          return Il2Cpp3.exports.arrayGetLength(this);
        }
        /** Gets the encompassing object of the current array. */
        get object() {
          return new Il2Cpp3.Object(this);
        }
        /** Gets the element at the specified index of the current array. */
        get(index) {
          if (index < 0 || index >= this.length) {
            raise(`cannot get element at index ${index} as the array length is ${this.length}`);
          }
          return this.elements.get(index);
        }
        /** Sets the element at the specified index of the current array. */
        set(index, value) {
          if (index < 0 || index >= this.length) {
            raise(`cannot set element at index ${index} as the array length is ${this.length}`);
          }
          this.elements.set(index, value);
        }
        /** */
        toString() {
          return this.isNull() ? "null" : `[${this.elements.read(this.length, 0)}]`;
        }
        /** Iterable. */
        *[Symbol.iterator]() {
          for (let i = 0; i < this.length; i++) {
            yield this.elements.get(i);
          }
        }
      }
      __decorate([
        lazy
      ], Array2.prototype, "elementSize", null);
      __decorate([
        lazy
      ], Array2.prototype, "elementType", null);
      __decorate([
        lazy
      ], Array2.prototype, "length", null);
      __decorate([
        lazy
      ], Array2.prototype, "object", null);
      __decorate([
        lazy
      ], Array2, "headerSize", null);
      Il2Cpp3.Array = Array2;
      function array(klass, lengthOrElements) {
        const length = typeof lengthOrElements == "number" ? lengthOrElements : lengthOrElements.length;
        const array2 = new Il2Cpp3.Array(Il2Cpp3.exports.arrayNew(klass, length));
        if (globalThis.Array.isArray(lengthOrElements)) {
          array2.elements.write(lengthOrElements);
        }
        return array2;
      }
      Il2Cpp3.array = array;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      let Assembly = class Assembly extends NativeStruct {
        /** Gets the image of this assembly. */
        get image() {
          if (Il2Cpp3.exports.assemblyGetImage.isNull()) {
            const runtimeModule = this.object.tryMethod("GetType", 1)?.invoke(Il2Cpp3.string("<Module>"))?.asNullable()?.tryMethod("get_Module")?.invoke() ?? this.object.tryMethod("GetModules", 1)?.invoke(false)?.get(0) ?? raise(`couldn't find the runtime module object of assembly ${this.name}`);
            return new Il2Cpp3.Image(runtimeModule.field("_impl").value);
          }
          return new Il2Cpp3.Image(Il2Cpp3.exports.assemblyGetImage(this));
        }
        /** Gets the name of this assembly. */
        get name() {
          return this.image.name.replace(".dll", "");
        }
        /** Gets the encompassing object of the current assembly. */
        get object() {
          for (const _ of Il2Cpp3.domain.object.method("GetAssemblies", 1).invoke(false)) {
            if (_.field("_mono_assembly").value.equals(this)) {
              return _;
            }
          }
          raise("couldn't find the object of the native assembly struct");
        }
      };
      __decorate([
        lazy
      ], Assembly.prototype, "name", null);
      __decorate([
        lazy
      ], Assembly.prototype, "object", null);
      Assembly = __decorate([
        recycle
      ], Assembly);
      Il2Cpp3.Assembly = Assembly;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      let Class = class Class extends NativeStruct {
        /** Gets the actual size of the instance of the current class. */
        get actualInstanceSize() {
          const SystemString = Il2Cpp3.corlib.class("System.String");
          const offset = SystemString.handle.offsetOf((_) => _.readInt() == SystemString.instanceSize - 2) ?? raise("couldn't find the actual instance size offset in the native class struct");
          getter(Il2Cpp3.Class.prototype, "actualInstanceSize", function() {
            return this.handle.add(offset).readS32();
          }, lazy);
          return this.actualInstanceSize;
        }
        /** Gets the array class which encompass the current class. */
        get arrayClass() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.classGetArrayClass(this, 1));
        }
        /** Gets the size of the object encompassed by the current array class. */
        get arrayElementSize() {
          return Il2Cpp3.exports.classGetArrayElementSize(this);
        }
        /** Gets the name of the assembly in which the current class is defined. */
        get assemblyName() {
          return Il2Cpp3.exports.classGetAssemblyName(this).readUtf8String().replace(".dll", "");
        }
        /** Gets the class that declares the current nested class. */
        get declaringClass() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.classGetDeclaringType(this)).asNullable();
        }
        /** Gets the encompassed type of this array, reference, pointer or enum type. */
        get baseType() {
          return new Il2Cpp3.Type(Il2Cpp3.exports.classGetBaseType(this)).asNullable();
        }
        /** Gets the class of the object encompassed or referred to by the current array, pointer or reference class. */
        get elementClass() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.classGetElementClass(this)).asNullable();
        }
        /** Gets the fields of the current class. */
        get fields() {
          return readNativeIterator((_) => Il2Cpp3.exports.classGetFields(this, _)).map((_) => new Il2Cpp3.Field(_));
        }
        /** Gets the flags of the current class. */
        get flags() {
          return Il2Cpp3.exports.classGetFlags(this);
        }
        /** Gets the full name (namespace + name) of the current class. */
        get fullName() {
          return this.namespace ? `${this.namespace}.${this.name}` : this.name;
        }
        /** Gets the generic class of the current class if the current class is inflated. */
        get genericClass() {
          const klass = this.image.tryClass(this.fullName)?.asNullable();
          return klass?.equals(this) ? null : klass ?? null;
        }
        /** Gets the generics parameters of this generic class. */
        get generics() {
          if (!this.isGeneric && !this.isInflated) {
            return [];
          }
          const types = this.type.object.method("GetGenericArguments").invoke();
          return globalThis.Array.from(types).map((_) => new Il2Cpp3.Class(Il2Cpp3.exports.classFromObject(_)));
        }
        /** Determines whether the GC has tracking references to the current class instances. */
        get hasReferences() {
          return !!Il2Cpp3.exports.classHasReferences(this);
        }
        /** Determines whether ther current class has a valid static constructor. */
        get hasStaticConstructor() {
          const staticConstructor = this.tryMethod(".cctor");
          return staticConstructor != null && !staticConstructor.virtualAddress.isNull();
        }
        /** Gets the image in which the current class is defined. */
        get image() {
          return new Il2Cpp3.Image(Il2Cpp3.exports.classGetImage(this));
        }
        /** Gets the size of the instance of the current class. */
        get instanceSize() {
          return Il2Cpp3.exports.classGetInstanceSize(this);
        }
        /** Determines whether the current class is abstract. */
        get isAbstract() {
          return !!Il2Cpp3.exports.classIsAbstract(this);
        }
        /** Determines whether the current class is blittable. */
        get isBlittable() {
          return !!Il2Cpp3.exports.classIsBlittable(this);
        }
        /** Determines whether the current class is an enumeration. */
        get isEnum() {
          return !!Il2Cpp3.exports.classIsEnum(this);
        }
        /** Determines whether the current class is a generic one. */
        get isGeneric() {
          return !!Il2Cpp3.exports.classIsGeneric(this);
        }
        /** Determines whether the current class is inflated. */
        get isInflated() {
          return !!Il2Cpp3.exports.classIsInflated(this);
        }
        /** Determines whether the current class is an interface. */
        get isInterface() {
          return !!Il2Cpp3.exports.classIsInterface(this);
        }
        /** Determines whether the current class is a struct. */
        get isStruct() {
          return this.isValueType && !this.isEnum;
        }
        /** Determines whether the current class is a value type. */
        get isValueType() {
          return !!Il2Cpp3.exports.classIsValueType(this);
        }
        /** Gets the interfaces implemented or inherited by the current class. */
        get interfaces() {
          return readNativeIterator((_) => Il2Cpp3.exports.classGetInterfaces(this, _)).map((_) => new Il2Cpp3.Class(_));
        }
        /** Gets the methods implemented by the current class. */
        get methods() {
          return readNativeIterator((_) => Il2Cpp3.exports.classGetMethods(this, _)).map((_) => new Il2Cpp3.Method(_));
        }
        /** Gets the name of the current class. */
        get name() {
          return Il2Cpp3.exports.classGetName(this).readUtf8String();
        }
        /** Gets the namespace of the current class. */
        get namespace() {
          return Il2Cpp3.exports.classGetNamespace(this).readUtf8String() || void 0;
        }
        /** Gets the classes nested inside the current class. */
        get nestedClasses() {
          return readNativeIterator((_) => Il2Cpp3.exports.classGetNestedClasses(this, _)).map((_) => new Il2Cpp3.Class(_));
        }
        /** Gets the class from which the current class directly inherits. */
        get parent() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.classGetParent(this)).asNullable();
        }
        /** Gets the pointer class of the current class. */
        get pointerClass() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.classFromObject(this.type.object.method("MakePointerType").invoke()));
        }
        /** Gets the rank (number of dimensions) of the current array class. */
        get rank() {
          let rank = 0;
          const name = this.name;
          for (let i = this.name.length - 1; i > 0; i--) {
            const c = name[i];
            if (c == "]")
              rank++;
            else if (c == "[" || rank == 0)
              break;
            else if (c == ",")
              rank++;
            else
              break;
          }
          return rank;
        }
        /** Gets a pointer to the static fields of the current class. */
        get staticFieldsData() {
          return Il2Cpp3.exports.classGetStaticFieldData(this);
        }
        /** Gets the size of the instance - as a value type - of the current class. */
        get valueTypeSize() {
          return Il2Cpp3.exports.classGetValueTypeSize(this, NULL);
        }
        /** Gets the type of the current class. */
        get type() {
          return new Il2Cpp3.Type(Il2Cpp3.exports.classGetType(this));
        }
        /** Allocates a new object of the current class. */
        alloc() {
          return new Il2Cpp3.Object(Il2Cpp3.exports.objectNew(this));
        }
        /** Gets the field identified by the given name. */
        field(name) {
          return this.tryField(name) ?? raise(`couldn't find field ${name} in class ${this.type.name}`);
        }
        /** Gets the hierarchy of the current class. */
        *hierarchy(options) {
          let klass = options?.includeCurrent ?? true ? this : this.parent;
          while (klass) {
            yield klass;
            klass = klass.parent;
          }
        }
        /** Builds a generic instance of the current generic class. */
        inflate(...classes) {
          if (!this.isGeneric) {
            raise(`cannot inflate class ${this.type.name} as it has no generic parameters`);
          }
          if (this.generics.length != classes.length) {
            raise(`cannot inflate class ${this.type.name} as it needs ${this.generics.length} generic parameter(s), not ${classes.length}`);
          }
          const types = classes.map((_) => _.type.object);
          const typeArray = Il2Cpp3.array(Il2Cpp3.corlib.class("System.Type"), types);
          const inflatedType = this.type.object.method("MakeGenericType", 1).invoke(typeArray);
          return new Il2Cpp3.Class(Il2Cpp3.exports.classFromObject(inflatedType));
        }
        /** Calls the static constructor of the current class. */
        initialize() {
          Il2Cpp3.exports.classInitialize(this);
          return this;
        }
        /** Determines whether an instance of `other` class can be assigned to a variable of the current type. */
        isAssignableFrom(other) {
          return !!Il2Cpp3.exports.classIsAssignableFrom(this, other);
        }
        /** Determines whether the current class derives from `other` class. */
        isSubclassOf(other, checkInterfaces) {
          return !!Il2Cpp3.exports.classIsSubclassOf(this, other, +checkInterfaces);
        }
        /** Gets the method identified by the given name and parameter count. */
        method(name, parameterCount = -1) {
          return this.tryMethod(name, parameterCount) ?? raise(`couldn't find method ${name} in class ${this.type.name}`);
        }
        /** Gets the nested class with the given name. */
        nested(name) {
          return this.tryNested(name) ?? raise(`couldn't find nested class ${name} in class ${this.type.name}`);
        }
        /** Allocates a new object of the current class and calls its default constructor. */
        new() {
          const object = this.alloc();
          const exceptionArray = Memory.alloc(Process.pointerSize);
          Il2Cpp3.exports.objectInitialize(object, exceptionArray);
          const exception = exceptionArray.readPointer();
          if (!exception.isNull()) {
            raise(new Il2Cpp3.Object(exception).toString());
          }
          return object;
        }
        /** Gets the field with the given name. */
        tryField(name) {
          return new Il2Cpp3.Field(Il2Cpp3.exports.classGetFieldFromName(this, Memory.allocUtf8String(name))).asNullable();
        }
        /** Gets the method with the given name and parameter count. */
        tryMethod(name, parameterCount = -1) {
          return new Il2Cpp3.Method(Il2Cpp3.exports.classGetMethodFromName(this, Memory.allocUtf8String(name), parameterCount)).asNullable();
        }
        /** Gets the nested class with the given name. */
        tryNested(name) {
          return this.nestedClasses.find((_) => _.name == name);
        }
        /** */
        toString() {
          const inherited = [this.parent].concat(this.interfaces);
          return `// ${this.assemblyName}
${this.isEnum ? `enum` : this.isStruct ? `struct` : this.isInterface ? `interface` : `class`} ${this.type.name}${inherited ? ` : ${inherited.map((_) => _?.type.name).join(`, `)}` : ``}
{
    ${this.fields.join(`
    `)}
    ${this.methods.join(`
    `)}
}`;
        }
        /** Executes a callback for every defined class. */
        static enumerate(block) {
          const callback = new NativeCallback((_) => block(new Il2Cpp3.Class(_)), "void", ["pointer", "pointer"]);
          return Il2Cpp3.exports.classForEach(callback, NULL);
        }
      };
      __decorate([
        lazy
      ], Class.prototype, "arrayClass", null);
      __decorate([
        lazy
      ], Class.prototype, "arrayElementSize", null);
      __decorate([
        lazy
      ], Class.prototype, "assemblyName", null);
      __decorate([
        lazy
      ], Class.prototype, "declaringClass", null);
      __decorate([
        lazy
      ], Class.prototype, "baseType", null);
      __decorate([
        lazy
      ], Class.prototype, "elementClass", null);
      __decorate([
        lazy
      ], Class.prototype, "fields", null);
      __decorate([
        lazy
      ], Class.prototype, "flags", null);
      __decorate([
        lazy
      ], Class.prototype, "fullName", null);
      __decorate([
        lazy
      ], Class.prototype, "generics", null);
      __decorate([
        lazy
      ], Class.prototype, "hasReferences", null);
      __decorate([
        lazy
      ], Class.prototype, "hasStaticConstructor", null);
      __decorate([
        lazy
      ], Class.prototype, "image", null);
      __decorate([
        lazy
      ], Class.prototype, "instanceSize", null);
      __decorate([
        lazy
      ], Class.prototype, "isAbstract", null);
      __decorate([
        lazy
      ], Class.prototype, "isBlittable", null);
      __decorate([
        lazy
      ], Class.prototype, "isEnum", null);
      __decorate([
        lazy
      ], Class.prototype, "isGeneric", null);
      __decorate([
        lazy
      ], Class.prototype, "isInflated", null);
      __decorate([
        lazy
      ], Class.prototype, "isInterface", null);
      __decorate([
        lazy
      ], Class.prototype, "isValueType", null);
      __decorate([
        lazy
      ], Class.prototype, "interfaces", null);
      __decorate([
        lazy
      ], Class.prototype, "methods", null);
      __decorate([
        lazy
      ], Class.prototype, "name", null);
      __decorate([
        lazy
      ], Class.prototype, "namespace", null);
      __decorate([
        lazy
      ], Class.prototype, "nestedClasses", null);
      __decorate([
        lazy
      ], Class.prototype, "parent", null);
      __decorate([
        lazy
      ], Class.prototype, "pointerClass", null);
      __decorate([
        lazy
      ], Class.prototype, "rank", null);
      __decorate([
        lazy
      ], Class.prototype, "staticFieldsData", null);
      __decorate([
        lazy
      ], Class.prototype, "valueTypeSize", null);
      __decorate([
        lazy
      ], Class.prototype, "type", null);
      Class = __decorate([
        recycle
      ], Class);
      Il2Cpp3.Class = Class;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      function delegate(klass, block) {
        const SystemDelegate = Il2Cpp3.corlib.class("System.Delegate");
        const SystemMulticastDelegate = Il2Cpp3.corlib.class("System.MulticastDelegate");
        if (!SystemDelegate.isAssignableFrom(klass)) {
          raise(`cannot create a delegate for ${klass.type.name} as it's a non-delegate class`);
        }
        if (klass.equals(SystemDelegate) || klass.equals(SystemMulticastDelegate)) {
          raise(`cannot create a delegate for neither ${SystemDelegate.type.name} nor ${SystemMulticastDelegate.type.name}, use a subclass instead`);
        }
        const delegate2 = klass.alloc();
        const key = delegate2.handle.toString();
        const Invoke = delegate2.tryMethod("Invoke") ?? raise(`cannot create a delegate for ${klass.type.name}, there is no Invoke method`);
        delegate2.method(".ctor").invoke(delegate2, Invoke.handle);
        const callback = Invoke.wrap(block);
        delegate2.field("method_ptr").value = callback;
        delegate2.field("invoke_impl").value = callback;
        Il2Cpp3._callbacksToKeepAlive[key] = callback;
        Il2Cpp3._liveDelegates.set(key, { d: delegate2, h: Il2Cpp3.exports.gcHandleNew(delegate2, 0) });
        return delegate2;
      }
      function releaseDelegate(delegate2) {
        const key = delegate2.handle.toString(), e = Il2Cpp3._liveDelegates.get(key);
        if (!e) return;
        Il2Cpp3._liveDelegates.delete(key);
        Il2Cpp3.exports.gcHandleFree(e.h);
        const cb = Il2Cpp3._callbacksToKeepAlive[key];
        setTimeout(() => {
          if (Il2Cpp3._callbacksToKeepAlive[key] === cb) delete Il2Cpp3._callbacksToKeepAlive[key];
        }, 5e3);
      }
      function neutralizeDelegates() {
        let n = 0;
        for (const [key, e] of Il2Cpp3._liveDelegates) {
          try {
            e.d.field("method_ptr").value = e.d.field("invoke_impl").value = Il2Cpp3.exports.domainGet;
            Il2Cpp3.exports.gcHandleFree(e.h);
            n++;
          } catch (err) {
          }
        }
        Il2Cpp3._liveDelegates.clear();
        return n;
      }
      Il2Cpp3.delegate = delegate;
      Il2Cpp3.releaseDelegate = releaseDelegate;
      Il2Cpp3.neutralizeDelegates = neutralizeDelegates;
      Il2Cpp3._liveDelegates = /* @__PURE__ */ new Map();
      Il2Cpp3._callbacksToKeepAlive = {};
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      let Domain = class Domain extends NativeStruct {
        /** Gets the assemblies that have been loaded into the execution context of the application domain. */
        get assemblies() {
          let handles = readNativeList((_) => Il2Cpp3.exports.domainGetAssemblies(this, _));
          if (handles.length == 0) {
            const assemblyObjects = this.object.method("GetAssemblies").overload().invoke();
            handles = globalThis.Array.from(assemblyObjects).map((_) => _.field("_mono_assembly").value);
          }
          return handles.map((_) => new Il2Cpp3.Assembly(_));
        }
        /** Gets the encompassing object of the application domain. */
        get object() {
          return Il2Cpp3.corlib.class("System.AppDomain").method("get_CurrentDomain").invoke();
        }
        /** Opens and loads the assembly with the given name. */
        assembly(name) {
          return this.tryAssembly(name) ?? raise(`couldn't find assembly ${name}`);
        }
        /** Attached a new thread to the application domain. */
        attach() {
          return new Il2Cpp3.Thread(Il2Cpp3.exports.threadAttach(this));
        }
        /** Opens and loads the assembly with the given name. */
        tryAssembly(name) {
          return new Il2Cpp3.Assembly(Il2Cpp3.exports.domainGetAssemblyFromName(this, Memory.allocUtf8String(name))).asNullable();
        }
      };
      __decorate([
        lazy
      ], Domain.prototype, "assemblies", null);
      __decorate([
        lazy
      ], Domain.prototype, "object", null);
      Domain = __decorate([
        recycle
      ], Domain);
      Il2Cpp3.Domain = Domain;
      getter(Il2Cpp3, "domain", () => {
        return new Il2Cpp3.Domain(Il2Cpp3.exports.domainGet());
      }, lazy);
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Field extends NativeStruct {
        /** Gets the class in which this field is defined. */
        get class() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.fieldGetClass(this));
        }
        /** Gets the flags of the current field. */
        get flags() {
          return Il2Cpp3.exports.fieldGetFlags(this);
        }
        /** Determines whether this field value is known at compile time. */
        get isLiteral() {
          return (this.flags & 64) != 0;
        }
        /** Determines whether this field is static. */
        get isStatic() {
          return (this.flags & 16) != 0;
        }
        /** Determines whether this field is thread static. */
        get isThreadStatic() {
          const offset = Il2Cpp3.corlib.class("System.AppDomain").field("type_resolve_in_progress").offset;
          getter(Il2Cpp3.Field.prototype, "isThreadStatic", function() {
            return this.offset == offset;
          }, lazy);
          return this.isThreadStatic;
        }
        /** Gets the access modifier of this field. */
        get modifier() {
          switch (this.flags & 7) {
            case 1:
              return "private";
            case 2:
              return "private protected";
            case 3:
              return "internal";
            case 4:
              return "protected";
            case 5:
              return "protected internal";
            case 6:
              return "public";
          }
        }
        /** Gets the name of this field. */
        get name() {
          return Il2Cpp3.exports.fieldGetName(this).readUtf8String();
        }
        /** Gets the offset of this field, calculated as the difference with its owner virtual address. */
        get offset() {
          return Il2Cpp3.exports.fieldGetOffset(this);
        }
        /** Gets the type of this field. */
        get type() {
          return new Il2Cpp3.Type(Il2Cpp3.exports.fieldGetType(this));
        }
        /** Gets the value of this field. */
        get value() {
          if (!this.isStatic) {
            raise(`cannot access instance field ${this.class.type.name}::${this.name} from a class, use an object instead`);
          }
          const handle = Memory.alloc(Process.pointerSize);
          Il2Cpp3.exports.fieldGetStaticValue(this.handle, handle);
          return Il2Cpp3.read(handle, this.type);
        }
        /** Sets the value of this field. Thread static or literal values cannot be altered yet. */
        set value(value) {
          if (!this.isStatic) {
            raise(`cannot access instance field ${this.class.type.name}::${this.name} from a class, use an object instead`);
          }
          if (this.isThreadStatic || this.isLiteral) {
            raise(`cannot write the value of field ${this.name} as it's thread static or literal`);
          }
          const handle = (
            // pointer-like values should be passed as-is, but boxed
            // value types (primitives included) must be unboxed first
            value instanceof Il2Cpp3.Object && this.type.class.isValueType ? value.unbox() : value instanceof NativeStruct ? value.handle : value instanceof NativePointer ? value : Il2Cpp3.write(Memory.alloc(this.type.class.valueTypeSize), value, this.type)
          );
          Il2Cpp3.exports.fieldSetStaticValue(this.handle, handle);
        }
        /** */
        toString() {
          return `${this.isThreadStatic ? `[ThreadStatic] ` : ``}${this.isStatic ? `static ` : ``}${this.type.name} ${this.name}${this.isLiteral ? ` = ${this.type.class.isEnum ? Il2Cpp3.read(this.value.handle, this.type.class.baseType) : this.value}` : ``};${this.isThreadStatic || this.isLiteral ? `` : ` // 0x${this.offset.toString(16)}`}`;
        }
        /**
         * @internal
         * Binds the current field to a {@link Il2Cpp.Object} or a
         * {@link Il2Cpp.ValueType} (also known as *instances*), so that it is
         * possible to retrieve its value - see {@link Il2Cpp.Field.value} for
         * details. \
         * Binding a static field is forbidden.
         */
        bind(instance) {
          if (this.isStatic) {
            raise(`cannot bind static field ${this.class.type.name}::${this.name} to an instance`);
          }
          const offset = this.offset - (instance instanceof Il2Cpp3.ValueType ? Il2Cpp3.Object.headerSize : 0);
          return new Proxy(this, {
            get(target, property) {
              if (property == "value") {
                return Il2Cpp3.read(instance.handle.add(offset), target.type);
              }
              return Reflect.get(target, property);
            },
            set(target, property, value) {
              if (property == "value") {
                Il2Cpp3.write(instance.handle.add(offset), value, target.type);
                return true;
              }
              return Reflect.set(target, property, value);
            }
          });
        }
      }
      __decorate([
        lazy
      ], Field.prototype, "class", null);
      __decorate([
        lazy
      ], Field.prototype, "flags", null);
      __decorate([
        lazy
      ], Field.prototype, "isLiteral", null);
      __decorate([
        lazy
      ], Field.prototype, "isStatic", null);
      __decorate([
        lazy
      ], Field.prototype, "isThreadStatic", null);
      __decorate([
        lazy
      ], Field.prototype, "modifier", null);
      __decorate([
        lazy
      ], Field.prototype, "name", null);
      __decorate([
        lazy
      ], Field.prototype, "offset", null);
      __decorate([
        lazy
      ], Field.prototype, "type", null);
      Il2Cpp3.Field = Field;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class GCHandle {
        handle;
        /** @internal */
        constructor(handle) {
          this.handle = handle;
        }
        /** Gets the object associated to this handle. */
        get target() {
          return new Il2Cpp3.Object(Il2Cpp3.exports.gcHandleGetTarget(this.handle)).asNullable();
        }
        /** Frees this handle. */
        free() {
          return Il2Cpp3.exports.gcHandleFree(this.handle);
        }
      }
      Il2Cpp3.GCHandle = GCHandle;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      let Image = class Image extends NativeStruct {
        /** Gets the assembly in which the current image is defined. */
        get assembly() {
          return new Il2Cpp3.Assembly(Il2Cpp3.exports.imageGetAssembly(this));
        }
        /** Gets the amount of classes defined in this image. */
        get classCount() {
          if (Il2Cpp3.exports.imageGetClassCount.isNull()) {
            return this.classes.length;
          } else {
            return Il2Cpp3.exports.imageGetClassCount(this);
          }
        }
        /** Gets the classes defined in this image. */
        get classes() {
          if (Il2Cpp3.exports.imageGetClass.isNull()) {
            const types = this.assembly.object.method("GetTypes").invoke(false);
            const classes = globalThis.Array.from(types, (_) => new Il2Cpp3.Class(Il2Cpp3.exports.classFromObject(_)));
            const Module = this.tryClass("<Module>");
            if (Module) {
              classes.unshift(Module);
            }
            return classes;
          } else {
            return globalThis.Array.from(globalThis.Array(this.classCount), (_, i) => new Il2Cpp3.Class(Il2Cpp3.exports.imageGetClass(this, i)));
          }
        }
        /** Gets the name of this image. */
        get name() {
          return Il2Cpp3.exports.imageGetName(this).readUtf8String();
        }
        /** Gets the class with the specified name defined in this image. */
        class(name) {
          return this.tryClass(name) ?? raise(`couldn't find class ${name} in assembly ${this.name}`);
        }
        /** Gets the class with the specified name defined in this image. */
        tryClass(name) {
          const dotIndex = name.lastIndexOf(".");
          const classNamespace = Memory.allocUtf8String(dotIndex == -1 ? "" : name.slice(0, dotIndex));
          const className = Memory.allocUtf8String(name.slice(dotIndex + 1));
          return new Il2Cpp3.Class(Il2Cpp3.exports.classFromName(this, classNamespace, className)).asNullable();
        }
      };
      __decorate([
        lazy
      ], Image.prototype, "assembly", null);
      __decorate([
        lazy
      ], Image.prototype, "classCount", null);
      __decorate([
        lazy
      ], Image.prototype, "classes", null);
      __decorate([
        lazy
      ], Image.prototype, "name", null);
      Image = __decorate([
        recycle
      ], Image);
      Il2Cpp3.Image = Image;
      getter(Il2Cpp3, "corlib", () => {
        return new Il2Cpp3.Image(Il2Cpp3.exports.getCorlib());
      }, lazy);
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class MemorySnapshot extends NativeStruct {
        /** Captures a memory snapshot. */
        static capture() {
          return new Il2Cpp3.MemorySnapshot();
        }
        /** Creates a memory snapshot with the given handle. */
        constructor(handle = Il2Cpp3.exports.memorySnapshotCapture()) {
          super(handle);
        }
        /** Gets any initialized class. */
        get classes() {
          return readNativeIterator((_) => Il2Cpp3.exports.memorySnapshotGetClasses(this, _)).map((_) => new Il2Cpp3.Class(_));
        }
        /** Gets the objects tracked by this memory snapshot. */
        get objects() {
          return readNativeList((_) => Il2Cpp3.exports.memorySnapshotGetObjects(this, _)).filter((_) => !_.isNull()).map((_) => new Il2Cpp3.Object(_));
        }
        /** Frees this memory snapshot. */
        free() {
          Il2Cpp3.exports.memorySnapshotFree(this);
        }
      }
      __decorate([
        lazy
      ], MemorySnapshot.prototype, "classes", null);
      __decorate([
        lazy
      ], MemorySnapshot.prototype, "objects", null);
      Il2Cpp3.MemorySnapshot = MemorySnapshot;
      function memorySnapshot(block) {
        const memorySnapshot2 = Il2Cpp3.MemorySnapshot.capture();
        const result = block(memorySnapshot2);
        memorySnapshot2.free();
        return result;
      }
      Il2Cpp3.memorySnapshot = memorySnapshot;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Method extends NativeStruct {
        /** Gets the class in which this method is defined. */
        get class() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.methodGetClass(this));
        }
        /** Gets the flags of the current method. */
        get flags() {
          return Il2Cpp3.exports.methodGetFlags(this, NULL);
        }
        /** Gets the implementation flags of the current method. */
        get implementationFlags() {
          const implementationFlagsPointer = Memory.alloc(Process.pointerSize);
          Il2Cpp3.exports.methodGetFlags(this, implementationFlagsPointer);
          return implementationFlagsPointer.readU32();
        }
        /** */
        get fridaSignature() {
          const types = [];
          for (const parameter of this.parameters) {
            types.push(parameter.type.fridaAlias);
          }
          if (this.nativeSignatureHasInstanceSlot) {
            types.unshift("pointer");
          }
          if (this.isInflated) {
            types.push("pointer");
          }
          return types;
        }
        /** Gets the generic parameters of this generic method. */
        get generics() {
          if (!this.isGeneric) {
            return [];
          }
          const types = this.object.method("GetGenericArguments").invoke();
          return globalThis.Array.from(types).map((_) => new Il2Cpp3.Class(Il2Cpp3.exports.classFromObject(_)));
        }
        /** Determines whether this method is external. */
        get isExternal() {
          return (this.implementationFlags & 4096) != 0;
        }
        /** Determines whether this method is generic. */
        get isGeneric() {
          return !!Il2Cpp3.exports.methodIsGeneric(this);
        }
        /** Determines whether this method is inflated (generic with a concrete type parameter). */
        get isInflated() {
          return !!Il2Cpp3.exports.methodIsInflated(this);
        }
        /** Determines whether this method is static. */
        get isStatic() {
          return !Il2Cpp3.exports.methodIsInstance(this);
        }
        /** Determines whether this method is synchronized. */
        get isSynchronized() {
          return (this.implementationFlags & 32) != 0;
        }
        /** Gets the access modifier of this method. */
        get modifier() {
          switch (this.flags & 7) {
            case 1:
              return "private";
            case 2:
              return "private protected";
            case 3:
              return "internal";
            case 4:
              return "protected";
            case 5:
              return "protected internal";
            case 6:
              return "public";
          }
        }
        /** Gets the name of this method. */
        get name() {
          return Il2Cpp3.exports.methodGetName(this).readUtf8String();
        }
        /** @internal */
        get nativeFunction() {
          return new NativeFunction(this.virtualAddress, this.returnType.fridaAlias, this.fridaSignature);
        }
        /** @internal */
        get nativeSignatureHasInstanceSlot() {
          return !this.isStatic || staticMethodsRequireInstanceParam();
        }
        /** Gets the encompassing object of the current method. */
        get object() {
          return new Il2Cpp3.Object(Il2Cpp3.exports.methodGetObject(this, NULL));
        }
        /** Gets the amount of parameters of this method. */
        get parameterCount() {
          return Il2Cpp3.exports.methodGetParameterCount(this);
        }
        /** Gets the parameters of this method. */
        get parameters() {
          return globalThis.Array.from(globalThis.Array(this.parameterCount), (_, i) => {
            const parameterName = Il2Cpp3.exports.methodGetParameterName(this, i).readUtf8String();
            const parameterType = Il2Cpp3.exports.methodGetParameterType(this, i);
            return new Il2Cpp3.Parameter(parameterName, i, new Il2Cpp3.Type(parameterType));
          });
        }
        /** Gets the relative virtual address (RVA) of this method. */
        get relativeVirtualAddress() {
          return this.virtualAddress.sub(Il2Cpp3.module.base);
        }
        /** Gets the return type of this method. */
        get returnType() {
          return new Il2Cpp3.Type(Il2Cpp3.exports.methodGetReturnType(this));
        }
        /** Gets the virtual address (VA) of this method. */
        get virtualAddress() {
          const offset = virtualAddressOffset();
          getter(Il2Cpp3.Method.prototype, "virtualAddress", function() {
            return this.handle.add(offset).readPointer();
          }, lazy);
          Il2Cpp3.corlib.class("System.Reflection.Module").method(".cctor").invoke();
          return this.virtualAddress;
        }
        /** Replaces the body of this method. */
        set implementation(block) {
          try {
            Interceptor.replace(this.virtualAddress, this.wrap(block));
          } catch (e) {
            switch (e.message) {
              case "access violation accessing 0x0":
                raise(`couldn't set implementation for method ${this.name} as it has a NULL virtual address`);
              case /unable to intercept function at \w+; please file a bug/.exec(e.message)?.input:
                warn(`couldn't set implementation for method ${this.name} as it may be a thunk`);
                break;
              case "already replaced this function":
                warn(`couldn't set implementation for method ${this.name} as it has already been replaced by a thunk`);
                break;
              default:
                throw e;
            }
          }
        }
        /** Creates a generic instance of the current generic method. */
        inflate(...classes) {
          if (!this.isGeneric || this.generics.length != classes.length) {
            for (const method of this.overloads()) {
              if (method.isGeneric && method.generics.length == classes.length) {
                return method.inflate(...classes);
              }
            }
            raise(`could not find inflatable signature of method ${this.name} with ${classes.length} generic parameter(s)`);
          }
          const types = classes.map((_) => _.type.object);
          const typeArray = Il2Cpp3.array(Il2Cpp3.corlib.class("System.Type"), types);
          const inflatedMethodObject = this.object.method("MakeGenericMethod", 1).invoke(typeArray);
          return new Il2Cpp3.Method(inflatedMethodObject.field("mhandle").value);
        }
        /** Invokes this method. */
        invoke(...parameters) {
          if (!this.isStatic) {
            raise(`cannot invoke non-static method ${this.name} as it must be invoked throught a Il2Cpp.Object, not a Il2Cpp.Class`);
          }
          return this.invokeRaw(NULL, ...parameters);
        }
        /** @internal */
        invokeRaw(instance, ...parameters) {
          const allocatedParameters = parameters.map(Il2Cpp3.toFridaValue);
          if (this.nativeSignatureHasInstanceSlot) {
            allocatedParameters.unshift(instance);
          }
          if (this.isInflated) {
            allocatedParameters.push(this.handle);
          }
          try {
            const returnValue = this.nativeFunction(...allocatedParameters);
            return Il2Cpp3.fromFridaValue(returnValue, this.returnType);
          } catch (e) {
            if (e == null) {
              raise("an unexpected native invocation exception occurred, this is due to parameter types mismatch");
            }
            switch (e.message) {
              case "bad argument count":
                raise(`couldn't invoke method ${this.name} as it needs ${this.parameterCount} parameter(s), not ${parameters.length}`);
              case "expected a pointer":
              case "expected number":
              case "expected array with fields":
                raise(`couldn't invoke method ${this.name} using incorrect parameter types`);
            }
            throw e;
          }
        }
        /** Gets the overloaded method with the given parameter types. */
        overload(...typeNamesOrClasses) {
          const method = this.tryOverload(...typeNamesOrClasses);
          return method ?? raise(`couldn't find overloaded method ${this.name}(${typeNamesOrClasses.map((_) => _ instanceof Il2Cpp3.Class ? _.type.name : _)})`);
        }
        /** @internal */
        *overloads() {
          for (const klass of this.class.hierarchy()) {
            for (const method of klass.methods) {
              if (this.name == method.name) {
                yield method;
              }
            }
          }
        }
        /** Gets the parameter with the given name. */
        parameter(name) {
          return this.tryParameter(name) ?? raise(`couldn't find parameter ${name} in method ${this.name}`);
        }
        /** Restore the original method implementation. */
        revert() {
          Interceptor.revert(this.virtualAddress);
          Interceptor.flush();
        }
        /** Gets the overloaded method with the given parameter types. */
        tryOverload(...typeNamesOrClasses) {
          const minScore = typeNamesOrClasses.length * 1;
          const maxScore = typeNamesOrClasses.length * 2;
          let candidate = void 0;
          loop: for (const method of this.overloads()) {
            if (method.parameterCount != typeNamesOrClasses.length)
              continue;
            let score = 0;
            let i = 0;
            for (const parameter of method.parameters) {
              const desiredTypeNameOrClass = typeNamesOrClasses[i];
              if (desiredTypeNameOrClass instanceof Il2Cpp3.Class) {
                if (parameter.type.is(desiredTypeNameOrClass.type)) {
                  score += 2;
                } else if (parameter.type.class.isAssignableFrom(desiredTypeNameOrClass)) {
                  score += 1;
                } else {
                  continue loop;
                }
              } else if (parameter.type.name == desiredTypeNameOrClass) {
                score += 2;
              } else {
                continue loop;
              }
              i++;
            }
            if (score < minScore) {
              continue;
            } else if (score == maxScore) {
              return method;
            } else if (candidate == void 0 || score > candidate[0]) {
              candidate = [score, method];
            } else if (score == candidate[0]) {
              let i2 = 0;
              for (const parameter of candidate[1].parameters) {
                if (parameter.type.class.isAssignableFrom(method.parameters[i2].type.class)) {
                  candidate = [score, method];
                  continue loop;
                }
                i2++;
              }
            }
          }
          return candidate?.[1];
        }
        /** Gets the parameter with the given name. */
        tryParameter(name) {
          return this.parameters.find((_) => _.name == name);
        }
        /** */
        toString() {
          return `${this.isStatic ? `static ` : ``}${this.returnType.name} ${this.name}${this.generics.length > 0 ? `<${this.generics.map((_) => _.type.name).join(",")}>` : ""}(${this.parameters.join(`, `)});${this.virtualAddress.isNull() ? `` : ` // 0x${this.relativeVirtualAddress.toString(16).padStart(8, `0`)}`}`;
        }
        /**
         * @internal
         * Binds the current method to a {@link Il2Cpp.Object} or a
         * {@link Il2Cpp.ValueType} (also known as *instances*), so that it is
         * possible to invoke it - see {@link Il2Cpp.Method.invoke} for
         * details. \
         * Binding a static method is forbidden.
         */
        bind(instance) {
          if (this.isStatic) {
            raise(`cannot bind static method ${this.class.type.name}::${this.name} to an instance`);
          }
          return new Proxy(this, {
            get(target, property, receiver) {
              switch (property) {
                case "invoke":
                  const handle = instance instanceof Il2Cpp3.ValueType ? target.class.isValueType ? instance.handle.sub(structMethodsRequireObjectInstances() ? Il2Cpp3.Object.headerSize : 0) : raise(`cannot invoke method ${target.class.type.name}::${target.name} against a value type, you must box it first`) : target.class.isValueType ? instance.handle.add(structMethodsRequireObjectInstances() ? 0 : Il2Cpp3.Object.headerSize) : instance.handle;
                  return target.invokeRaw.bind(target, handle);
                case "overloads":
                  return function* () {
                    for (const method of target[property]()) {
                      if (!method.isStatic) {
                        yield method;
                      }
                    }
                  };
                case "inflate":
                case "overload":
                case "tryOverload":
                  const member = Reflect.get(target, property).bind(receiver);
                  return function(...args) {
                    return member(...args)?.bind(instance);
                  };
              }
              return Reflect.get(target, property);
            }
          });
        }
        /** @internal */
        wrap(block) {
          const parameterStartIndex = +this.nativeSignatureHasInstanceSlot;
          return new NativeCallback((...args) => {
            const thisObject = this.isStatic ? this.class : this.class.isValueType ? new Il2Cpp3.ValueType(args[0].add(structMethodsRequireObjectInstances() ? Il2Cpp3.Object.headerSize : 0), this.class.type) : new Il2Cpp3.Object(args[0]);
            const parameters = this.parameters.map((_, i) => Il2Cpp3.fromFridaValue(args[i + parameterStartIndex], _.type));
            const result = block.call(thisObject, ...parameters);
            return Il2Cpp3.toFridaValue(result);
          }, this.returnType.fridaAlias, this.fridaSignature);
        }
        /**
         * Attempts to find a {@link Il2Cpp.Method} given its virtual address, that is, the native
         * function's first instruction address.
         *
         * Please note that different generic methods (or methods belonging to generic classes) may
         * share the same virtual address due to IL2CPP generic sharing: as a consequence, an
         * unexpected `Il2Cpp.Method` might be returned. However, such shared virtual addresses are
         * not actually invocable, so any address taken from runtime execution (e.g. from tracing)
         * is not affected.
         *
         * To resolve a method from any address within the native function body, use
         * {@link Il2Cpp.Method.fromAnyAddress}.
         * ```ts
         * const virtualAddress: NativePointer = ...;
         * Il2Cpp.Method.fromVirtualAddress(virtualAddress);
         * ```
         */
        static fromVirtualAddress(virtualAddress) {
          return this.tryFromVirtualAddress(virtualAddress) ?? raise(`couldn't find method at virtual address ${virtualAddress}`);
        }
        /**
         * Just like {@link Il2Cpp.Method.fromVirtualAddress}, but returns `undefined` if no method
         * is found.
         * ```ts
         * const virtualAddress: NativePointer = ...;
         * Il2Cpp.Method.tryFromVirtualAddress(virtualAddress);
         * ```
         */
        static tryFromVirtualAddress(virtualAddress) {
          if (virtualAddress.isNull()) {
            raise("method virtual address cannot be null");
          }
          const rangeProvider = function* () {
            yield* rangesHavingMethodDefinitionsCache.values();
            yield* Process.enumerateRanges("rw-").filter((_) => _.file == void 0);
          };
          for (const range of rangeProvider()) {
            let matches;
            try {
              matches = Memory.scanSync(range.base, range.size, virtualAddress.toMatchPattern());
            } catch (_) {
              continue;
            }
            for (const { address } of matches) {
              const method = new Il2Cpp3.Method(address.sub(virtualAddressOffset()));
              try {
                if (method.name == null) {
                  continue;
                }
              } catch (_) {
                continue;
              }
              const currentRange = rangesHavingMethodDefinitionsCache.get(range.base.toInt32());
              if (currentRange == void 0 || currentRange.size != range.size) {
                rangesHavingMethodDefinitionsCache.set(range.base.toInt32(), range);
              }
              return method;
            }
          }
        }
        /**
         * Attempts to find a {@link Il2Cpp.Method} given its relative virtual address, that is,
         * the native function's first instruction offset from the IL2CPP module base.
         * ```ts
         * Il2Cpp.Method.fromRelativeVirtualAddress("0x004ac1e");
         * ```
         */
        static fromRelativeVirtualAddress(relativeVirtualAddress) {
          return this.tryFromRelativeVirtualAddress(relativeVirtualAddress) ?? raise(`couldn't find method with RVA 0x${relativeVirtualAddress.toString(16)}`);
        }
        /**
         * Just like {@link Il2Cpp.Method.fromRelativeVirtualAddress}, but returns `undefined`
         * if no method is found.
         * ```ts
         * Il2Cpp.Method.tryFromVirtualAddress("0x004ac1e");
         * ```
         */
        static tryFromRelativeVirtualAddress(relativeVirtualAddress) {
          return this.tryFromVirtualAddress(Il2Cpp3.module.base.add(ptr(relativeVirtualAddress)));
        }
        /**
         * Attempts to find the {@link Il2Cpp.Method} whose native function contains the given
         * address.
         * Unlike {@link Il2Cpp.Method.fromVirtualAddress}, this accepts any address within the
         * native function body, not only its first instruction address.
         *
         * This combines {@link Process.findFunctionRange} and
         * {@link Il2Cpp.Method.fromVirtualAddress}.
         * ```ts
         * const address: NativePointer = ...;
         * Il2Cpp.Method.fromAnyAddress(address);
         * ```
         */
        static fromAnyAddress(address) {
          return this.tryFromAnyAddress(address) ?? raise(`couldn't find method containing address ${address}`);
        }
        /**
         * Just like {@link Il2Cpp.Method.fromAnyAddress}, but returns `undefined` if no method
         * is found.
         * ```ts
         * const address: NativePointer = ...;
         * Il2Cpp.Method.tryFromAnyAddress(address);
         * ```
         */
        static tryFromAnyAddress(address) {
          const range = Process.findFunctionRange(address);
          return range == null ? void 0 : this.tryFromVirtualAddress(range.base);
        }
      }
      __decorate([
        lazy
      ], Method.prototype, "class", null);
      __decorate([
        lazy
      ], Method.prototype, "flags", null);
      __decorate([
        lazy
      ], Method.prototype, "implementationFlags", null);
      __decorate([
        lazy
      ], Method.prototype, "fridaSignature", null);
      __decorate([
        lazy
      ], Method.prototype, "generics", null);
      __decorate([
        lazy
      ], Method.prototype, "isExternal", null);
      __decorate([
        lazy
      ], Method.prototype, "isGeneric", null);
      __decorate([
        lazy
      ], Method.prototype, "isInflated", null);
      __decorate([
        lazy
      ], Method.prototype, "isStatic", null);
      __decorate([
        lazy
      ], Method.prototype, "isSynchronized", null);
      __decorate([
        lazy
      ], Method.prototype, "modifier", null);
      __decorate([
        lazy
      ], Method.prototype, "name", null);
      __decorate([
        lazy
      ], Method.prototype, "nativeFunction", null);
      __decorate([
        lazy
      ], Method.prototype, "object", null);
      __decorate([
        lazy
      ], Method.prototype, "parameterCount", null);
      __decorate([
        lazy
      ], Method.prototype, "parameters", null);
      __decorate([
        lazy
      ], Method.prototype, "relativeVirtualAddress", null);
      __decorate([
        lazy
      ], Method.prototype, "returnType", null);
      Il2Cpp3.Method = Method;
      let staticMethodsRequireInstanceParam = () => {
        const SystemObject = Il2Cpp3.corlib.class("System.Object");
        const Equals = new NativeFunction(SystemObject.method("Equals", 2).virtualAddress, "bool", ["pointer", "pointer"]);
        const sentinel = SystemObject.new();
        const equality = Equals(sentinel, sentinel);
        const result = !equality;
        return (staticMethodsRequireInstanceParam = () => result)();
      };
      let structMethodsRequireObjectInstances = () => {
        const object = Il2Cpp3.corlib.class("System.Int64").alloc();
        object.field("m_value").value = 3735928559;
        const result = object.method("Equals", 1).overload(object.class).invokeRaw(object, 3735928559);
        return (structMethodsRequireObjectInstances = () => result)();
      };
      let virtualAddressOffset = () => {
        const FilterTypeName = Il2Cpp3.corlib.class("System.Reflection.Module").initialize().field("FilterTypeName").value;
        const FilterTypeNameMethodPointer = FilterTypeName.field("method_ptr").value;
        const FilterTypeNameMethod = FilterTypeName.field("method").value;
        const offset = FilterTypeNameMethod.offsetOf((_) => _.readPointer().equals(FilterTypeNameMethodPointer)) ?? raise("couldn't find the virtual address offset in the native method struct");
        return (virtualAddressOffset = () => offset)();
      };
      const rangesHavingMethodDefinitionsCache = /* @__PURE__ */ new Map();
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Object2 extends NativeStruct {
        /** Gets the Il2CppObject struct size, possibly equal to `Process.pointerSize * 2`. */
        static get headerSize() {
          return Il2Cpp3.corlib.class("System.Object").instanceSize;
        }
        /**
         * Returns the same object, but having its parent class as class.
         * It basically is the C# `base` keyword, so that parent members can be
         * accessed.
         *
         * **Example** \
         * Consider the following classes:
         * ```csharp
         * class Foo
         * {
         *     int foo()
         *     {
         *          return 1;
         *     }
         * }
         * class Bar : Foo
         * {
         *     new int foo()
         *     {
         *          return 2;
         *     }
         * }
         * ```
         * then:
         * ```ts
         * const Bar: Il2Cpp.Class = ...;
         * const bar = Bar.new();
         *
         * console.log(bar.foo()); // 2
         * console.log(bar.base.foo()); // 1
         * ```
         */
        get base() {
          if (this.class.parent == null) {
            raise(`class ${this.class.type.name} has no parent`);
          }
          return new Proxy(this, {
            get(target, property, receiver) {
              if (property == "class") {
                return Reflect.get(target, property).parent;
              } else if (property == "base") {
                return Reflect.getOwnPropertyDescriptor(Il2Cpp3.Object.prototype, property).get.bind(receiver)();
              }
              return Reflect.get(target, property);
            }
          });
        }
        /** Gets the class of this object. */
        get class() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.objectGetClass(this));
        }
        /** Returns a monitor for this object. */
        get monitor() {
          return new Il2Cpp3.Object.Monitor(this);
        }
        /** Gets the size of the current object. */
        get size() {
          return Il2Cpp3.exports.objectGetSize(this);
        }
        /** Gets the non-static field with the given name of the current class hierarchy. */
        field(name) {
          return this.tryField(name) ?? raise(`couldn't find non-static field ${name} in hierarchy of class ${this.class.type.name}`);
        }
        /** Gets the non-static method with the given name (and optionally parameter count) of the current class hierarchy. */
        method(name, parameterCount = -1) {
          return this.tryMethod(name, parameterCount) ?? raise(`couldn't find non-static method ${name} in hierarchy of class ${this.class.type.name}`);
        }
        /** Creates a reference to this object. */
        ref(pin) {
          return new Il2Cpp3.GCHandle(Il2Cpp3.exports.gcHandleNew(this, +pin));
        }
        /** Gets the correct virtual method from the given virtual method. */
        virtualMethod(method) {
          return new Il2Cpp3.Method(Il2Cpp3.exports.objectGetVirtualMethod(this, method)).bind(this);
        }
        /** Gets the non-static field with the given name of the current class hierarchy, if it exists. */
        tryField(name) {
          const field = this.class.tryField(name);
          if (field?.isStatic) {
            for (const klass of this.class.hierarchy({ includeCurrent: false })) {
              for (const field2 of klass.fields) {
                if (field2.name == name && !field2.isStatic) {
                  return field2.bind(this);
                }
              }
            }
            return void 0;
          }
          return field?.bind(this);
        }
        /** Gets the non-static method with the given name (and optionally parameter count) of the current class hierarchy, if it exists. */
        tryMethod(name, parameterCount = -1) {
          const method = this.class.tryMethod(name, parameterCount);
          if (method?.isStatic) {
            for (const klass of this.class.hierarchy()) {
              for (const method2 of klass.methods) {
                if (method2.name == name && !method2.isStatic && (parameterCount < 0 || method2.parameterCount == parameterCount)) {
                  return method2.bind(this);
                }
              }
            }
            return void 0;
          }
          return method?.bind(this);
        }
        /** */
        toString() {
          return this.isNull() ? "null" : this.method("ToString", 0).invoke().content ?? "null";
        }
        /** Unboxes the value type (either a primitive, a struct or an enum) out of this object. */
        unbox() {
          return this.class.isValueType ? new Il2Cpp3.ValueType(Il2Cpp3.exports.objectUnbox(this), this.class.type) : raise(`couldn't unbox instances of ${this.class.type.name} as they are not value types`);
        }
        /** Creates a weak reference to this object. */
        weakRef(trackResurrection) {
          return new Il2Cpp3.GCHandle(Il2Cpp3.exports.gcHandleNewWeakRef(this, +trackResurrection));
        }
      }
      __decorate([
        lazy
      ], Object2.prototype, "class", null);
      __decorate([
        lazy
      ], Object2.prototype, "size", null);
      __decorate([
        lazy
      ], Object2, "headerSize", null);
      Il2Cpp3.Object = Object2;
      (function(Object3) {
        class Monitor {
          handle;
          /** @internal */
          constructor(handle) {
            this.handle = handle;
          }
          /** Acquires an exclusive lock on the current object. */
          enter() {
            return Il2Cpp3.exports.monitorEnter(this.handle);
          }
          /** Release an exclusive lock on the current object. */
          exit() {
            return Il2Cpp3.exports.monitorExit(this.handle);
          }
          /** Notifies a thread in the waiting queue of a change in the locked object's state. */
          pulse() {
            return Il2Cpp3.exports.monitorPulse(this.handle);
          }
          /** Notifies all waiting threads of a change in the object's state. */
          pulseAll() {
            return Il2Cpp3.exports.monitorPulseAll(this.handle);
          }
          /** Attempts to acquire an exclusive lock on the current object. */
          tryEnter(timeout) {
            return !!Il2Cpp3.exports.monitorTryEnter(this.handle, timeout);
          }
          /** Releases the lock on an object and attempts to block the current thread until it reacquires the lock. */
          tryWait(timeout) {
            return !!Il2Cpp3.exports.monitorTryWait(this.handle, timeout);
          }
          /** Releases the lock on an object and blocks the current thread until it reacquires the lock. */
          wait() {
            return Il2Cpp3.exports.monitorWait(this.handle);
          }
        }
        Object3.Monitor = Monitor;
      })(Object2 = Il2Cpp3.Object || (Il2Cpp3.Object = {}));
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Parameter {
        /** Name of this parameter. */
        name;
        /** Position of this parameter. */
        position;
        /** Type of this parameter. */
        type;
        constructor(name, position, type) {
          this.name = name;
          this.position = position;
          this.type = type;
        }
        /** */
        toString() {
          return `${this.type.name} ${this.name}`;
        }
      }
      Il2Cpp3.Parameter = Parameter;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Pointer extends NativeStruct {
        type;
        constructor(handle, type) {
          super(handle);
          this.type = type;
        }
        /** Gets the element at the given index. */
        get(index) {
          return Il2Cpp3.read(this.handle.add(index * this.type.class.arrayElementSize), this.type);
        }
        /** Reads the given amount of elements starting at the given offset. */
        read(length, offset = 0) {
          const values = new globalThis.Array(length);
          for (let i = 0; i < length; i++) {
            values[i] = this.get(i + offset);
          }
          return values;
        }
        /** Sets the given element at the given index */
        set(index, value) {
          Il2Cpp3.write(this.handle.add(index * this.type.class.arrayElementSize), value, this.type);
        }
        /** */
        toString() {
          return this.handle.toString();
        }
        /** Writes the given elements starting at the given index. */
        write(values, offset = 0) {
          for (let i = 0; i < values.length; i++) {
            this.set(i + offset, values[i]);
          }
        }
      }
      Il2Cpp3.Pointer = Pointer;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Reference extends NativeStruct {
        type;
        constructor(handle, type) {
          super(handle);
          this.type = type;
        }
        /** Gets the element referenced by the current reference. */
        get value() {
          return Il2Cpp3.read(this.handle, this.type);
        }
        /** Sets the element referenced by the current reference. */
        set value(value) {
          Il2Cpp3.write(this.handle, value, this.type);
        }
        /** */
        toString() {
          return this.isNull() ? "null" : `->${this.value}`;
        }
      }
      Il2Cpp3.Reference = Reference;
      function reference(value, type) {
        const handle = Memory.alloc(Process.pointerSize);
        switch (typeof value) {
          case "boolean":
            return new Il2Cpp3.Reference(handle.writeS8(+value), Il2Cpp3.corlib.class("System.Boolean").type);
          case "number":
            switch (type?.enumValue) {
              case Il2Cpp3.Type.Enum.UBYTE:
                return new Il2Cpp3.Reference(handle.writeU8(value), type);
              case Il2Cpp3.Type.Enum.BYTE:
                return new Il2Cpp3.Reference(handle.writeS8(value), type);
              case Il2Cpp3.Type.Enum.CHAR:
              case Il2Cpp3.Type.Enum.USHORT:
                return new Il2Cpp3.Reference(handle.writeU16(value), type);
              case Il2Cpp3.Type.Enum.SHORT:
                return new Il2Cpp3.Reference(handle.writeS16(value), type);
              case Il2Cpp3.Type.Enum.UINT:
                return new Il2Cpp3.Reference(handle.writeU32(value), type);
              case Il2Cpp3.Type.Enum.INT:
                return new Il2Cpp3.Reference(handle.writeS32(value), type);
              case Il2Cpp3.Type.Enum.ULONG:
                return new Il2Cpp3.Reference(handle.writeU64(value), type);
              case Il2Cpp3.Type.Enum.LONG:
                return new Il2Cpp3.Reference(handle.writeS64(value), type);
              case Il2Cpp3.Type.Enum.FLOAT:
                return new Il2Cpp3.Reference(handle.writeFloat(value), type);
              case Il2Cpp3.Type.Enum.DOUBLE:
                return new Il2Cpp3.Reference(handle.writeDouble(value), type);
            }
          case "object":
            if (value instanceof Il2Cpp3.ValueType || value instanceof Il2Cpp3.Pointer) {
              return new Il2Cpp3.Reference(value.handle, value.type);
            } else if (value instanceof Il2Cpp3.Object) {
              return new Il2Cpp3.Reference(handle.writePointer(value), value.class.type);
            } else if (value instanceof Il2Cpp3.String || value instanceof Il2Cpp3.Array) {
              return new Il2Cpp3.Reference(handle.writePointer(value), value.object.class.type);
            } else if (value instanceof NativePointer) {
              switch (type?.enumValue) {
                case Il2Cpp3.Type.Enum.NUINT:
                case Il2Cpp3.Type.Enum.NINT:
                  return new Il2Cpp3.Reference(handle.writePointer(value), type);
              }
            } else if (value instanceof Int64) {
              return new Il2Cpp3.Reference(handle.writeS64(value), Il2Cpp3.corlib.class("System.Int64").type);
            } else if (value instanceof UInt64) {
              return new Il2Cpp3.Reference(handle.writeU64(value), Il2Cpp3.corlib.class("System.UInt64").type);
            }
          default:
            raise(`couldn't create a reference to ${value} using an unhandled type ${type?.name}`);
        }
      }
      Il2Cpp3.reference = reference;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class String2 extends NativeStruct {
        /** Gets the content of this string. */
        get content() {
          return Il2Cpp3.exports.stringGetChars(this).readUtf16String(this.length);
        }
        /** @unsafe Sets the content of this string - it may write out of bounds! */
        set content(value) {
          const offset = Il2Cpp3.string("vfsfitvnm").handle.offsetOf((_) => _.readInt() == 9) ?? raise("couldn't find the length offset in the native string struct");
          globalThis.Object.defineProperty(Il2Cpp3.String.prototype, "content", {
            set(value2) {
              Il2Cpp3.exports.stringGetChars(this).writeUtf16String(value2 ?? "");
              this.handle.add(offset).writeS32(value2?.length ?? 0);
            }
          });
          this.content = value;
        }
        /** Gets the length of this string. */
        get length() {
          return Il2Cpp3.exports.stringGetLength(this);
        }
        /** Gets the encompassing object of the current string. */
        get object() {
          return new Il2Cpp3.Object(this);
        }
        /** */
        toString() {
          return this.isNull() ? "null" : `"${this.content}"`;
        }
      }
      Il2Cpp3.String = String2;
      function string(content) {
        return new Il2Cpp3.String(Il2Cpp3.exports.stringNew(Memory.allocUtf8String(content ?? "")));
      }
      Il2Cpp3.string = string;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class Thread extends NativeStruct {
        /**
         * Gets the managed thread associated with the given native thread id (if any).
         *
         * This is an alternative to {@link Il2Cpp.attachedThreads}:
         * ```ts
         * async function findAllThreads() {
         *     const promises = Process.enumerateThreads().map(thread => Il2Cpp.Thread.fromId(thread.id));
         *     return (await Promise.all(promises)).filter(thread => thread != null);
         * }
         * ```
         */
        static fromId(threadId) {
          return Process.runOnThread(threadId, () => Il2Cpp3.currentThread);
        }
        /**
         * Gets the native (operative system) thread id of this thread, or a negative number if
         * it's not available.
         */
        get id() {
          let get = function() {
            return this.internal.field("thread_id").value.toNumber();
          };
          if (Process.platform != "windows") {
            const currentThreadId = Process.getCurrentThreadId();
            const currentPosixThread = ptr(get.apply(Il2Cpp3.currentThread));
            const offset = currentPosixThread.offsetOf((_) => _.readS32() == currentThreadId, 1024) ?? raise(`couldn't find the offset for determining the kernel id of a posix thread`);
            const getPosixThreadHandle = get;
            get = function() {
              const handle = ptr(getPosixThreadHandle.apply(this));
              if (handle.isNull()) {
                warn(`couldn't find thread id for ${this.handle}; returning a negative number, expect breakage`);
                return -1;
              }
              return handle.add(offset).readS32();
            };
          }
          getter(Il2Cpp3.Thread.prototype, "id", get, lazy);
          return this.id;
        }
        /**
         * Gets the internal managed thread (`System.Threading.InternalThread`) of this thread - actually a
         * [`MonoInternalThread`](https://github.com/mono/mono/blob/0f53e9e151d92944cacab3e24ac359410c606df6/mono/metadata/object-internals.h#L575).
         */
        get internal() {
          return this.object.tryField("internal_thread")?.value ?? // in older Unity versions, `System.Threading.Thread` already was a `MonoInternalThread`
          this.object;
        }
        /** Determines whether the current thread is the garbage collector finalizer one. */
        get isFinalizer() {
          return !Il2Cpp3.exports.threadIsVm(this);
        }
        /** Gets the managed id of the current thread. */
        get managedId() {
          return this.object.method("get_ManagedThreadId").invoke();
        }
        /** Gets the encompassing object of the current thread. */
        get object() {
          return new Il2Cpp3.Object(this);
        }
        /** @internal */
        get staticData() {
          return this.internal.field("static_data").value;
        }
        /** @internal */
        get synchronizationContext() {
          const get_ExecutionContext = this.object.tryMethod("GetMutableExecutionContext") ?? this.object.method("get_ExecutionContext");
          const executionContext = get_ExecutionContext.invoke();
          const synchronizationContext = executionContext.tryField("_syncContext")?.value ?? executionContext.tryMethod("get_SynchronizationContext")?.invoke() ?? this.tryLocalValue(Il2Cpp3.corlib.class("System.Threading.SynchronizationContext"));
          return synchronizationContext?.asNullable() ?? null;
        }
        /** Detaches the thread from the application domain. */
        detach() {
          return Il2Cpp3.exports.threadDetach(this);
        }
        /** Schedules a callback on the current thread. */
        schedule(block) {
          const Post = this.synchronizationContext?.tryMethod("Post");
          if (Post == null) {
            return Process.runOnThread(this.id, block);
          }
          return new Promise((resolve) => {
            const delegate = Il2Cpp3.delegate(Il2Cpp3.corlib.class("System.Threading.SendOrPostCallback"), () => {
              try {
                const result = block();
                setImmediate(() => resolve(result));
              } finally {
                Il2Cpp3.releaseDelegate(delegate);
              }
            });
            Post.invoke(delegate, NULL);
          });
        }
        /** @internal */
        tryLocalValue(klass) {
          for (let i = 0; i < 16; i++) {
            const base = this.staticData.add(i * Process.pointerSize).readPointer();
            if (!base.isNull()) {
              const object = new Il2Cpp3.Object(base.readPointer()).asNullable();
              if (object?.class?.isSubclassOf(klass, false)) {
                return object;
              }
            }
          }
        }
      }
      __decorate([
        lazy
      ], Thread.prototype, "internal", null);
      __decorate([
        lazy
      ], Thread.prototype, "isFinalizer", null);
      __decorate([
        lazy
      ], Thread.prototype, "managedId", null);
      __decorate([
        lazy
      ], Thread.prototype, "object", null);
      __decorate([
        lazy
      ], Thread.prototype, "staticData", null);
      __decorate([
        lazy
      ], Thread.prototype, "synchronizationContext", null);
      Il2Cpp3.Thread = Thread;
      getter(Il2Cpp3, "attachedThreads", () => {
        if (Il2Cpp3.exports.threadGetAttachedThreads.isNull()) {
          const currentThread = Il2Cpp3.currentThread ?? raise("current thread is not attached to IL2CPP");
          const pattern = currentThread.handle.toMatchPattern();
          const rangeProvider = function* () {
            try {
              yield* Il2Cpp3.gc.heapSections;
            } catch (_) {
            }
            yield Process.getRangeByAddress(Il2Cpp3.corlib.assembly.object);
            yield Process.getRangeByAddress(Il2Cpp3.corlib.class("System.Threading.Thread").staticFieldsData);
            yield* Process.enumerateRanges("rw-").filter((_) => _.file == void 0);
          };
          for (const range of rangeProvider()) {
            let matches = [];
            try {
              matches = Memory.scanSync(range.base, range.size, pattern);
            } catch (_) {
            }
            if (matches.length == 1) {
              const threads = [];
              const iter = (index) => {
                const handle = matches[0].address.add(index * Process.pointerSize).readPointer();
                if (!handle.isNull() && Process.findRangeByAddress(handle) != null) {
                  const thread = new Il2Cpp3.Thread(handle);
                  if (thread.object.class.equals(currentThread.object.class)) {
                    return threads.push(thread);
                  }
                }
              };
              for (let i = 0; iter(i); i--)
                ;
              threads.reverse();
              for (let i = 1; iter(i); i++)
                ;
              return threads;
            }
          }
          raise("couldn't collect attached threads");
        }
        return readNativeList(Il2Cpp3.exports.threadGetAttachedThreads).map((_) => new Il2Cpp3.Thread(_));
      });
      getter(Il2Cpp3, "currentThread", () => {
        return new Il2Cpp3.Thread(Il2Cpp3.exports.threadGetCurrent()).asNullable();
      });
      getter(Il2Cpp3, "mainThread", () => {
        return Il2Cpp3.attachedThreads[0];
      });
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      let Type = class Type extends NativeStruct {
        /** */
        static get Enum() {
          const _ = (_2, block = (_3) => _3) => block(Il2Cpp3.corlib.class(_2)).type.enumValue;
          const initial = {
            VOID: _("System.Void"),
            BOOLEAN: _("System.Boolean"),
            CHAR: _("System.Char"),
            BYTE: _("System.SByte"),
            UBYTE: _("System.Byte"),
            SHORT: _("System.Int16"),
            USHORT: _("System.UInt16"),
            INT: _("System.Int32"),
            UINT: _("System.UInt32"),
            LONG: _("System.Int64"),
            ULONG: _("System.UInt64"),
            NINT: _("System.IntPtr"),
            NUINT: _("System.UIntPtr"),
            FLOAT: _("System.Single"),
            DOUBLE: _("System.Double"),
            POINTER: _("System.IntPtr", (_2) => _2.field("m_value")),
            VALUE_TYPE: _("System.Decimal"),
            OBJECT: _("System.Object"),
            STRING: _("System.String"),
            CLASS: _("System.Array"),
            ARRAY: _("System.Void", (_2) => _2.arrayClass),
            NARRAY: _("System.Void", (_2) => new Il2Cpp3.Class(Il2Cpp3.exports.classGetArrayClass(_2, 2))),
            GENERIC_INSTANCE: _("System.Int32", (_2) => _2.interfaces.find((_3) => _3.name.endsWith("`1")))
          };
          Reflect.defineProperty(this, "Enum", { value: initial });
          return addFlippedEntries({
            ...initial,
            VAR: _("System.Action`1", (_2) => _2.generics[0]),
            MVAR: _("System.Array", (_2) => _2.method("AsReadOnly", 1).generics[0])
          });
        }
        /** Gets the class of this type. */
        get class() {
          return new Il2Cpp3.Class(Il2Cpp3.exports.typeGetClass(this));
        }
        /** */
        get fridaAlias() {
          function getValueTypeFields(type) {
            const instanceFields = type.class.fields.filter((_) => !_.isStatic);
            return instanceFields.length == 0 ? ["char"] : instanceFields.map((_) => _.type.fridaAlias);
          }
          if (this.isByReference) {
            return "pointer";
          }
          switch (this.enumValue) {
            case Il2Cpp3.Type.Enum.VOID:
              return "void";
            case Il2Cpp3.Type.Enum.BOOLEAN:
              return "bool";
            case Il2Cpp3.Type.Enum.CHAR:
              return "uchar";
            case Il2Cpp3.Type.Enum.BYTE:
              return "int8";
            case Il2Cpp3.Type.Enum.UBYTE:
              return "uint8";
            case Il2Cpp3.Type.Enum.SHORT:
              return "int16";
            case Il2Cpp3.Type.Enum.USHORT:
              return "uint16";
            case Il2Cpp3.Type.Enum.INT:
              return "int32";
            case Il2Cpp3.Type.Enum.UINT:
              return "uint32";
            case Il2Cpp3.Type.Enum.LONG:
              return "int64";
            case Il2Cpp3.Type.Enum.ULONG:
              return "uint64";
            case Il2Cpp3.Type.Enum.FLOAT:
              return "float";
            case Il2Cpp3.Type.Enum.DOUBLE:
              return "double";
            case Il2Cpp3.Type.Enum.NINT:
            case Il2Cpp3.Type.Enum.NUINT:
            case Il2Cpp3.Type.Enum.POINTER:
            case Il2Cpp3.Type.Enum.STRING:
            case Il2Cpp3.Type.Enum.ARRAY:
            case Il2Cpp3.Type.Enum.NARRAY:
              return "pointer";
            case Il2Cpp3.Type.Enum.VALUE_TYPE:
              return this.class.isEnum ? this.class.baseType.fridaAlias : getValueTypeFields(this);
            case Il2Cpp3.Type.Enum.CLASS:
            case Il2Cpp3.Type.Enum.OBJECT:
            case Il2Cpp3.Type.Enum.GENERIC_INSTANCE:
              return this.class.isStruct ? getValueTypeFields(this) : this.class.isEnum ? this.class.baseType.fridaAlias : "pointer";
            default:
              return "pointer";
          }
        }
        /** Determines whether this type is passed by reference. */
        get isByReference() {
          return this.name.endsWith("&");
        }
        /** Determines whether this type is primitive. */
        get isPrimitive() {
          switch (this.enumValue) {
            case Il2Cpp3.Type.Enum.BOOLEAN:
            case Il2Cpp3.Type.Enum.CHAR:
            case Il2Cpp3.Type.Enum.BYTE:
            case Il2Cpp3.Type.Enum.UBYTE:
            case Il2Cpp3.Type.Enum.SHORT:
            case Il2Cpp3.Type.Enum.USHORT:
            case Il2Cpp3.Type.Enum.INT:
            case Il2Cpp3.Type.Enum.UINT:
            case Il2Cpp3.Type.Enum.LONG:
            case Il2Cpp3.Type.Enum.ULONG:
            case Il2Cpp3.Type.Enum.FLOAT:
            case Il2Cpp3.Type.Enum.DOUBLE:
            case Il2Cpp3.Type.Enum.NINT:
            case Il2Cpp3.Type.Enum.NUINT:
              return true;
            default:
              return false;
          }
        }
        /** Gets the name of this type. */
        get name() {
          const handle = Il2Cpp3.exports.typeGetName(this);
          try {
            return handle.readUtf8String();
          } finally {
            Il2Cpp3.free(handle);
          }
        }
        /** Gets the encompassing object of the current type. */
        get object() {
          return new Il2Cpp3.Object(Il2Cpp3.exports.typeGetObject(this));
        }
        /** Gets the {@link Il2Cpp.Type.Enum} value of the current type. */
        get enumValue() {
          return Il2Cpp3.exports.typeGetTypeEnum(this);
        }
        is(other) {
          if (Il2Cpp3.exports.typeEquals.isNull()) {
            return this.object.method("Equals").invoke(other.object);
          }
          return !!Il2Cpp3.exports.typeEquals(this, other);
        }
        /** */
        toString() {
          return this.name;
        }
      };
      __decorate([
        lazy
      ], Type.prototype, "class", null);
      __decorate([
        lazy
      ], Type.prototype, "fridaAlias", null);
      __decorate([
        lazy
      ], Type.prototype, "isByReference", null);
      __decorate([
        lazy
      ], Type.prototype, "isPrimitive", null);
      __decorate([
        lazy
      ], Type.prototype, "name", null);
      __decorate([
        lazy
      ], Type.prototype, "object", null);
      __decorate([
        lazy
      ], Type.prototype, "enumValue", null);
      __decorate([
        lazy
      ], Type, "Enum", null);
      Type = __decorate([
        recycle
      ], Type);
      Il2Cpp3.Type = Type;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    (function(Il2Cpp3) {
      class ValueType extends NativeStruct {
        type;
        constructor(handle, type) {
          super(handle);
          this.type = type;
        }
        /** Boxes the current value type in a object. */
        box() {
          return new Il2Cpp3.Object(Il2Cpp3.exports.valueTypeBox(this.type.class, this));
        }
        /** Gets the non-static field with the given name of the current class hierarchy. */
        field(name) {
          return this.tryField(name) ?? raise(`couldn't find non-static field ${name} in hierarchy of class ${this.type.name}`);
        }
        /** Gets the non-static method with the given name (and optionally parameter count) of the current class hierarchy. */
        method(name, parameterCount = -1) {
          return this.tryMethod(name, parameterCount) ?? raise(`couldn't find non-static method ${name} in hierarchy of class ${this.type.name}`);
        }
        /** Gets the non-static field with the given name of the current class hierarchy, if it exists. */
        tryField(name) {
          const field = this.type.class.tryField(name);
          if (field?.isStatic) {
            for (const klass of this.type.class.hierarchy()) {
              for (const field2 of klass.fields) {
                if (field2.name == name && !field2.isStatic) {
                  return field2.bind(this);
                }
              }
            }
            return void 0;
          }
          return field?.bind(this);
        }
        /** Gets the non-static method with the given name (and optionally parameter count) of the current class hierarchy, if it exists. */
        tryMethod(name, parameterCount = -1) {
          const method = this.type.class.tryMethod(name, parameterCount);
          if (method?.isStatic) {
            for (const klass of this.type.class.hierarchy()) {
              for (const method2 of klass.methods) {
                if (method2.name == name && !method2.isStatic && (parameterCount < 0 || method2.parameterCount == parameterCount)) {
                  return method2.bind(this);
                }
              }
            }
            return void 0;
          }
          return method?.bind(this);
        }
        /** */
        toString() {
          const ToString = this.method("ToString", 0);
          return this.isNull() ? "null" : (
            // If ToString is defined within a value type class, we can
            // avoid a boxing operation.
            ToString.class.isValueType ? ToString.invoke().content ?? "null" : this.box().toString() ?? "null"
          );
        }
      }
      Il2Cpp3.ValueType = ValueType;
    })(Il2Cpp2 || (Il2Cpp2 = {}));
    globalThis.Il2Cpp = Il2Cpp2;
  }
});

// msrc/lib/initonce.js
var require_initonce = __commonJS({
  "msrc/lib/initonce.js"() {
    init_node_globals();
    init_dist();
    var orig = Il2Cpp.initialize;
    var shared = null;
    function corlibUp() {
      return new Promise(function(resolve) {
        (function poll() {
          var up = false;
          try {
            up = !!Process.findModuleByName("GameAssembly.dll") && !Il2Cpp.exports.getCorlib().isNull();
          } catch (e) {
            up = false;
          }
          if (up) setTimeout(function() {
            resolve(false);
          }, 250);
          else setTimeout(poll, 10);
        })();
      });
    }
    Il2Cpp.initialize = function(blocking) {
      if (!shared) shared = Promise.race([orig.call(Il2Cpp, blocking), corlibUp()]);
      return shared;
    };
  }
});

// msrc/lib/perfcache.js
var init_perfcache = __esm({
  "msrc/lib/perfcache.js"() {
    init_node_globals();
    (function() {
      var GD = function() {
        try {
          var p = Process.mainModule.path;
          return p.substring(0, p.lastIndexOf("\\"));
        } catch (e) {
          return ".";
        }
      }();
      var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
      function plog(s) {
        try {
          var f = new File(LG, "a");
          f.write((/* @__PURE__ */ new Date()).toISOString().substr(11, 12) + " [perfcache] " + s + "\n");
          f.close();
        } catch (e) {
        }
      }
      try {
        var off = false;
        try {
          off = JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).perfcache === false;
        } catch (e) {
        }
        if (off) {
          plog("off (perfcache: false)");
          return;
        }
        var I = globalThis.Il2Cpp;
        if (!I || !I.Class || !I.Class.prototype.tryMethod) {
          plog("NOT installed: no Il2Cpp bridge");
          return;
        }
        var orig = I.Class.prototype.tryMethod, cache = /* @__PURE__ */ new Map(), hits = 0, misses = 0;
        I.Class.prototype.tryMethod = function(name, parameterCount) {
          if (parameterCount === void 0) parameterCount = -1;
          var k = this.handle.toString() + "|" + name + "|" + parameterCount, e = cache.get(k);
          if (e === void 0) {
            e = { m: orig.call(this, name, parameterCount) };
            cache.set(k, e);
            misses++;
          } else hits++;
          return e.m;
        };
        setTimeout(function() {
          plog("after 60 s: " + misses + " lookups built, " + hits + " served from cache");
        }, 6e4);
        plog("ready");
      } catch (e) {
        plog("NOT installed: " + e);
      }
    })();
  }
});

// msrc/lib/loader.js
function loadMods() {
  var GD = function() {
    try {
      var p = Process.mainModule.path;
      return p.substring(0, p.lastIndexOf("\\"));
    } catch (e) {
      return ".";
    }
  }();
  var DIR = GD + "\\ffec-mods", LG = GD + "\\ffec-gadget.log";
  function log(s) {
    try {
      var f = new File(LG, "a");
      f.write((/* @__PURE__ */ new Date()).toISOString().substr(11, 12) + " [loader] " + s + "\n");
      f.close();
    } catch (e) {
    }
  }
  function rank(n) {
    var i = ORDER.indexOf(n.replace(/^ffec-/, "").replace(/\.js$/, ""));
    return i < 0 ? 999 : i;
  }
  var names;
  try {
    names = File.readAllText(DIR + "\\ffec-mods.txt").split(/\r?\n/).map(function(l) {
      return l.trim();
    }).filter(function(n) {
      return /^ffec-[a-z0-9-]+\.js$/.test(n) && n !== "ffec-core.js";
    });
  } catch (e) {
    log("no list of mod files (" + DIR + "\\ffec-mods.txt): " + e + " - only core is running");
    return;
  }
  names.sort(function(a, b) {
    return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0);
  });
  var ok = 0, bad = [];
  names.forEach(function(n) {
    var src;
    try {
      src = File.readAllText(DIR + "\\" + n);
    } catch (e) {
      bad.push(n);
      log(n + ": unreadable: " + e);
      return;
    }
    try {
      Script.evaluate("/ffec-mods/" + n, '"use strict";\n' + src);
      ok++;
    } catch (e) {
      bad.push(n);
      log(n + ": FAILED to load: " + e);
    }
  });
  log("loaded " + ok + " of " + names.length + " mod files" + (bad.length ? "; failed: " + bad.join(", ") : ""));
}
var ORDER;
var init_loader = __esm({
  "msrc/lib/loader.js"() {
    init_node_globals();
    ORDER = [
      "fast-scene-changes",
      "no-quit-crash",
      "skip-logos",
      "story-dungeon-speed",
      "log-qua",
      "exchange-9999",
      "text-shadows",
      "atb-spacing",
      "all-buff-icons",
      "no-save-freeze",
      "fast-guild-records",
      "no-load-pause",
      "fast-party-update",
      "keep-files-loaded",
      "fast-menu-tabs",
      "clean-title-menu"
    ];
  }
});

// msrc/mods/core.js
var require_core = __commonJS({
  "msrc/mods/core.js"() {
    init_node_globals();
    init_dist();
    var import_initonce = __toESM(require_initonce());
    init_perfcache();
    init_loader();
    var GAMEDIR = (() => {
      try {
        var p = Process.mainModule.path;
        return p.substring(0, p.lastIndexOf("\\"));
      } catch (e) {
        return ".";
      }
    })();
    var FEATURES = GAMEDIR + "\\ffec-features.json";
    var LOG = GAMEDIR + "\\ffec-gadget.log";
    function wlog(s) {
      try {
        var f = new File(LOG, "a");
        f.write(s + "\n");
        f.close();
      } catch (e) {
      }
    }
    var ffecUnload = [];
    globalThis.ffecOnUnload = (fn) => {
      ffecUnload.push(fn);
    };
    var ffecPatched = [];
    var ffecPatchedAt = /* @__PURE__ */ new Set();
    var realMemory = Memory;
    var realPatchCode = realMemory.patchCode;
    globalThis.Memory = Object.create(realMemory, { patchCode: { value: function(at, size, apply) {
      const p = ptr(at), key = p.toString() + ":" + size;
      if (!ffecPatchedAt.has(key)) {
        ffecPatchedAt.add(key);
        ffecPatched.push([p, size, p.readByteArray(size)]);
      }
      return realPatchCode.call(realMemory, p, size, apply);
    } } });
    rpc.exports.dispose = () => {
      let n = 0, r = 0;
      for (const fn of ffecUnload.splice(0).reverse()) try {
        fn();
        n++;
      } catch (e) {
        wlog(`! unload step: ${e}`);
      }
      let dn = 0;
      try {
        dn = Il2Cpp.neutralizeDelegates();
      } catch (e) {
        wlog(`! unload delegates: ${e}`);
      }
      wlog(`unload: ${dn} live delegate(s) neutralized`);
      for (const [p, size, orig] of ffecPatched.splice(0).reverse()) try {
        realPatchCode.call(realMemory, p, size, (c) => c.writeByteArray(orig));
        r++;
      } catch (e) {
        wlog(`! unload restore ${p}: ${e}`);
      }
      globalThis.Memory = realMemory;
      wlog(`unload: ${r} code patch(es) restored`);
      try {
        const t = Il2Cpp.currentThread;
        if (t) t.detach();
        wlog(`unload: ${n} undo step(s) run, il2cpp thread ${t ? "detached" : "was not attached"}`);
      } catch (e) {
        wlog(`! unload detach: ${e}`);
      }
    };
    var feat = { limitbreaks: true, enemy: true, enemyskills: true, speed: 2, text: false, intro: false };
    function readFeatures() {
      try {
        var txt = File.readAllText(FEATURES).replace(/^\uFEFF/, "");
        var j = JSON.parse(txt);
        feat.limitbreaks = j.limitbreaks !== false;
        feat.enemy = j.enemy !== false;
        feat.enemyskills = "enemyskills" in j ? j.enemyskills !== false : feat.enemy;
        var s = Number(j.speed);
        feat.speed = s >= 1 && s <= 8 ? s : 2;
        feat.text = j.text === true;
        feat.intro = j.intro === true;
        feat.cursor = j.cursor === true;
        feat.storyskip = j.storyskip === true;
        feat.storychoice = j.storychoice === true;
        feat.unlockskip = j.unlockskip === true;
        feat.menuspeed = j.menuspeed === true;
        feat.drawskipall = j.drawskipall === true;
        feat.runbg = j.runbg === true;
        feat.stampskip = j.stampskip === true;
        feat.stampfast = j.stampfast === true;
        feat.drawmovieskip = j.drawmovieskip === true;
        feat.drawautotap = j.drawautotap === true;
        feat.drawoutfit = j.drawoutfit === true;
        feat.drawcast = j.drawcast === true;
        feat.drawmatch = j.drawmatch === true;
        feat.stampautotap = j.stampautotap === true;
        feat.introautotap = j.introautotap === true;
        feat.battleautoskip = j.battleautoskip === true;
        var tm = Number(j.turbomult);
        feat.turbomult = tm >= 1 && tm <= 5 ? tm : 1;
        feat.solocards = j.solocards === true;
        var sf = Number(j.solofont);
        feat.solofont = sf >= 10 && sf <= 100 ? sf : 0;
        feat.campaignbadges = j.campaignbadges === true;
        var nl = Number(j.namelen);
        feat.namelen = nl >= 10 && nl <= 30 ? nl : 20;
        feat.serverfights = j["probe-serverfights"] === true;
      } catch (e) {
      }
    }
    readFeatures();
    function ts() {
      return (/* @__PURE__ */ new Date()).toISOString().substr(11, 12);
    }
    var HEALTH = GAMEDIR + "\\ffec-health.json";
    var LOADED_AT = (/* @__PURE__ */ new Date()).toISOString();
    var REUNION = (() => {
      var h = "C:\\Windows\\System32\\drivers\\etc\\hosts";
      try {
        var k = Process.getModuleByName("kernel32.dll").path;
        h = k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts";
      } catch (e) {
      }
      try {
        return File.readAllText(h).split(/\r?\n/).some((l) => !/^\s*#/.test(l) && l.includes("# ec_server") && l.includes("game-q74z3cyn.app.gl.ffviiec.com"));
      } catch (e) {
        wlog(`hosts unreadable (${e}) - not Reunion's server`);
        return false;
      }
    })();
    function health(up) {
      try {
        var f = new File(HEALTH, "w");
        f.write(JSON.stringify({ pid: Process.id, loaded: LOADED_AT, il2cpp: up, standdown: !REUNION, time: (/* @__PURE__ */ new Date()).toISOString() }));
        f.close();
      } catch (e) {
      }
    }
    health(!REUNION);
    if (!REUNION) wlog(`=== ffec-core ${(/* @__PURE__ */ new Date()).toISOString()}: hosts don't point the game at Reunion ("# ec_server") - another server/launcher, no Reunion mods loaded`);
    wlog(`=== ffec-lbskip loaded ${(/* @__PURE__ */ new Date()).toISOString()} exe=${GAMEDIR} lb=${feat.limitbreaks} enemy=${feat.enemy} enemyskills=${feat.enemyskills} speed=${feat.speed} text=${feat.text} intro=${feat.intro}`);
    if (REUNION) Il2Cpp.perform(() => {
      wlog("perform: il2cpp ready");
      health(true);
      const img = Il2Cpp.domain.assembly("Assembly-CSharp").image;
      try {
        const eosGa = Process.getModuleByName("GameAssembly.dll").base;
        const EOS_OLD = [24, 127, 242, 20, 161, 1, 0, 0];
        const EOS_NEW = [0, 176, 110, 122, 112, 230, 0, 0];
        const EOS_SITES = [[23702159, 186, "GetStatusByLocalTime"], [23704560, 184, "FallbackDatetimeMs"], [23756875, 185, "ShowPostMovieScreenAsync"]];
        const eosHex = (a) => a.map((x) => x.toString(16).padStart(2, "0")).join(" ");
        const eosSame = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
        const eosRead = (rva, n) => Array.from(new Uint8Array(eosGa.add(rva).readByteArray(n)));
        const eosM = img.class("Command.OutGame.DirectionUtility").method("GetStatusByLocalTime", 0).virtualAddress;
        if (!eosM.equals(eosGa.add(23702096))) throw new Error(`DirectionUtility.GetStatusByLocalTime at ${eosM.sub(eosGa)}, expected 0x169aa50 - not game 4.0.0, nothing written`);
        const eosState = EOS_SITES.map(([rva, op]) => {
          const b = eosRead(rva, 10);
          if (b[0] !== 72 || b[1] !== op) return "bad";
          return eosSame(b.slice(2), EOS_OLD) ? "old" : eosSame(b.slice(2), EOS_NEW) ? "new" : "bad";
        });
        if (eosState.includes("bad")) throw new Error(`unexpected bytes ${EOS_SITES.map(([rva]) => `0x${rva.toString(16)}: ${eosHex(eosRead(rva, 10))}`).join(", ")} - not game 4.0.0, nothing written`);
        let eosDone = 0;
        EOS_SITES.forEach(([rva, , name], i) => {
          if (eosState[i] === "new") {
            wlog(`${ts()} eos-time-off: ${name} 0x${rva.toString(16)} already 9999-01-01 (an earlier load)`);
            return;
          }
          Memory.patchCode(eosGa.add(rva + 2), 8, (code) => code.writeByteArray(EOS_NEW));
          if (!eosSame(eosRead(rva + 2, 8), EOS_NEW)) throw new Error(`${name} 0x${rva.toString(16)}: write did not take (${eosHex(eosRead(rva, 10))})`);
          eosDone++;
          wlog(`${ts()} eos-time-off: ${name} 0x${rva.toString(16)} 2026-10-07 05:59:59 -> 9999-01-01`);
        });
        wlog(`${ts()} eos-time-off: on (${eosDone} written, ${EOS_SITES.length - eosDone} already) - the End of Service Notice can't come from the game's clock`);
      } catch (e) {
        wlog(`! eos-time-off: ${e}`);
      }
      const ON0 = Object.assign({}, feat), coreOn = [], coreOff = [];
      const want = (name, on) => {
        (on ? coreOn : coreOff).push(name);
        return !!on;
      };
      const LATE = [];
      const lazy2 = (name, on0, onNow, install) => {
        if (want(name, on0)) install();
        else LATE.push({ name, onNow, install, done: false });
      };
      const writeCoreFeatures = () => {
        try {
          const f = new File(GAMEDIR + "\\ffec-core-features.json", "w");
          f.write(JSON.stringify({ pid: Process.id, loaded: LOADED_AT, on: coreOn, off: coreOff }));
          f.close();
        } catch (e) {
        }
      };
      let drawSceneHooked = false, drawScene = false;
      const ensureDrawScene = () => {
        if (drawSceneHooked) return;
        drawSceneHooked = true;
        try {
          const gsb = img.class("Command.OutGame.Gacha.GachaSceneBehaviour");
          Interceptor.attach(gsb.method("OnBeginExecute", 1).virtualAddress, { onEnter() {
            drawScene = true;
          } });
          Interceptor.attach(gsb.method("OnBeginCleanup", 1).virtualAddress, { onEnter() {
            drawScene = false;
          } });
        } catch (e) {
          wlog(`! draw scene hooks: ${e}`);
        }
      };
      try {
        const SB_REWARD = { 1: 3, 2: 4, 3: 6, 4: 8, 5: 9, 6: 12 };
        const SB_NEW = { 1: 6, 2: 6, 3: 12, 4: 12, 5: 18, 6: 18 };
        let sb_logged = 0;
        const sb_cell = img.class("Command.OutGame.StaminaBoost.StaminaBoostToggleButtonCell");
        Interceptor.attach(sb_cell.method("GetDescriptionText", 1).virtualAddress, {
          onEnter(args) {
            this.sbType = args[1].toInt32();
          },
          onLeave(retval) {
            try {
              if (retval.isNull()) return;
              const r = SB_REWARD[this.sbType];
              if (!r) return;
              const txt = new Il2Cpp.String(retval).content || "";
              const re = new RegExp("(^|[^#0-9A-Za-z])" + r + "(?![0-9])", "g");
              let last = null, m;
              while ((m = re.exec(txt)) !== null) last = m;
              if (sb_logged < 3) {
                sb_logged++;
                wlog(`staminax4: type ${this.sbType} orig "${txt}" ${last ? "-> " + SB_NEW[this.sbType] : "(no match)"}`);
              }
              if (!last) return;
              const at = last.index + last[1].length;
              const out = txt.slice(0, at) + String(SB_NEW[this.sbType]) + txt.slice(at + String(r).length);
              retval.replace(Il2Cpp.string(out).handle);
            } catch (e) {
              wlog(`! staminax4: ${e}`);
            }
          }
        });
        wlog(`staminax4: GetDescriptionText hooked (6/12/18 display)`);
      } catch (e) {
        wlog(`! staminax4 hook: ${e}`);
      }
      const time = Il2Cpp.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Time");
      const getTS = () => time.method("get_timeScale").invoke();
      const setTS = (v) => time.method("set_timeScale").invoke(v);
      if (ON0.serverfights === true) wlog(`${ts()} [dmg] probe-serverfights on (reunion_cmd.py diag): Max Battle Damage + battle-server-skip hooks and the score-dungeon boss patch NOT installed - solo fights go to the battle server (our hub)`);
      else try {
        const ga = Process.getModuleByName("GameAssembly.dll");
        const A = (rva) => ga.base.add(rva);
        const dlog = (s) => wlog(`${ts()} [dmg] ${s}`);
        const bsSetup = img.class("Command.Battle.BattleSystem").methods.find((m) => m.name === "Setup" && m.parameterCount === 13);
        if (!bsSetup || !bsSetup.virtualAddress.equals(A(20054320))) throw new Error(`BattleSystem.Setup at ${bsSetup ? bsSetup.virtualAddress.sub(ga.base) : "?"}, expected 0x1320130 - not game 4.0.0, Max Battle Damage hooks not installed`);
        const HOSTS = (() => {
          try {
            const k = Process.getModuleByName("kernel32.dll").path;
            return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts";
          } catch (e) {
            return "C:\\Windows\\System32\\drivers\\etc\\hosts";
          }
        })();
        const ourServer = () => {
          try {
            return File.readAllText(HOSTS).split(/\r?\n/).some((l) => !/^\s*#/.test(l) && l.includes("# ec_server") && l.includes("game-q74z3cyn.app.gl.ffviiec.com"));
          } catch (e) {
            dlog(`hosts unreadable (${e}) - treating as Square's servers`);
            return false;
          }
        };
        const USES_BATTLE_SERVER = 156, DAMAGE_INFO = 200, SHIFT = 20;
        const nsp = img.class("Command.Battle.BattleSceneBehaviour").field("NextSetupParameter");
        let paramClass = null, dcLocal = false, dcScene = false, dcFightActive = false, pendingScore = null;
        let srvSolo = false;
        Interceptor.attach(A(30419584), { onLeave(p) {
          if (p.isNull() || !ourServer()) return;
          paramClass = p.readPointer();
          p.add(USES_BATTLE_SERVER).writeU8(0);
          dlog("damage-challenge party screen -> UsesBattleServer 0");
        } });
        const done2 = Memory.alloc(16);
        const sig = ["pointer", "pointer", "uint64", "int", "int64", "int", "int64", "pointer"];
        let orig = null;
        const repl = new NativeCallback(function(ret, self, token, battleType, partyId, stamina, targetId, mi) {
          if (ourServer()) {
            ret.writeByteArray(done2.readByteArray(16));
            dcLocal = true;
            dcScene = true;
            srvSolo = battleType !== 15;
            dlog(`battle server skipped (type ${battleType}, party ${partyId}, target ${targetId}) - fighting locally`);
            return ret;
          }
          return orig(ret, self, token, battleType, partyId, stamina, targetId, mi);
        }, "pointer", sig);
        orig = new NativeFunction(Interceptor.replaceFast(A(30356720), repl), "pointer", sig);
        Interceptor.attach(A(20054320), { onEnter(a) {
          if (!dcLocal) {
            try {
              const o = nsp.value;
              if (o === null || o.isNull()) return;
              const id = o.handle.add(272).readS64();
              if (id < 1 || id > 1e5 || !ourServer()) return;
              dcFightActive = true;
              pendingScore = null;
              dlog(`BattleSystem.Setup for battle ${id} without a fresh start (Retry) - score will be carried`);
            } catch (e) {
              dlog(`! setup retry check: ${e}`);
              return;
            }
          }
          dcLocal = false;
          a[1] = ptr(1);
          a[2] = ptr(0);
          a[3] = ptr(0);
          dlog("BattleSystem.Setup -> withLogic=1 isMulti=0 usesBattleServer=0");
        } });
        Interceptor.attach(A(21561840), { onEnter() {
          try {
            const o = nsp.value;
            if (o === null || o.isNull()) return;
            const p = o.handle, id = p.add(272).readS64();
            if (id < 1 || id > 1e5) {
              if (srvSolo && ourServer()) {
                const was2 = `isMulti=${p.add(64).readU8()} usesBattleServer=${p.add(66).readU8()}`;
                p.add(64).writeU8(0);
                p.add(66).writeU8(0);
                srvSolo = false;
                dlog(`scene for a server-run solo fight (${was2}) -> isMulti=0 usesBattleServer=0`);
              }
              return;
            }
            if (!ourServer()) {
              dlog(`battle ${id} on Square's servers - untouched`);
              return;
            }
            const was = `isMulti=${p.add(64).readU8()} usesBattleServer=${p.add(66).readU8()}`;
            p.add(64).writeU8(0);
            p.add(66).writeU8(0);
            dcLocal = true;
            dcFightActive = true;
            pendingScore = null;
            dcScene = false;
            dlog(`scene for battle ${id} (${was}) -> isMulti=0 usesBattleServer=0`);
          } catch (e) {
            dlog(`! scene param: ${e}`);
          }
        } });
        Interceptor.attach(A(18802960), {
          onEnter(a) {
            this.dmg = a[1].toInt32();
          },
          onLeave() {
            if (dcFightActive && this.dmg > 0) {
              pendingScore = this.dmg;
              dlog(`battle finished: total damage ${this.dmg}`);
            }
          }
        });
        Interceptor.attach(A(44738816), { onEnter(a) {
          if (pendingScore === null) return;
          const f = a[0].add(24), id = f.readS64();
          if (id.compare(int64(0)) <= 0 || id.compare(int64(1 << SHIFT)) >= 0) {
            dlog(`end request id ${id} out of range, score not attached`);
            pendingScore = null;
            return;
          }
          const sent = id.add(int64(pendingScore).shl(SHIFT));
          f.writeS64(sent);
          dlog(`damage/challenge/battle/end: battle ${id} score ${pendingScore} -> sent id ${sent}`);
          pendingScore = null;
          dcFightActive = false;
        } });
        wlog(`dmg: Max Battle Damage hooks installed (our server now: ${ourServer()})`);
      } catch (e) {
        wlog(`! dmg hooks: ${e}`);
      }
      try {
        const at = Process.getModuleByName("GameAssembly.dll").base.add(17121731);
        const JNE = 117, JMP = 235;
        const head = Array.from(new Uint8Array(at.readByteArray(6)));
        const okCmp = [131, 120, 32, 3].every((x, i) => x === head[i]) && head[5] === 17;
        if (!okCmp || head[4] !== JNE && head[4] !== JMP) throw new Error(`unexpected bytes ${head.map((x) => x.toString(16)).join(" ")} - not game 4.0.0, left alone`);
        const HOSTS = (() => {
          try {
            const k = Process.getModuleByName("kernel32.dll").path;
            return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts";
          } catch (e) {
            return "C:\\Windows\\System32\\drivers\\etc\\hosts";
          }
        })();
        const ours = () => {
          try {
            return File.readAllText(HOSTS).split(/\r?\n/).some((l) => !/^\s*#/.test(l) && l.includes("# ec_server") && l.includes("game-q74z3cyn.app.gl.ffviiec.com"));
          } catch (e) {
            return false;
          }
        };
        let patched = head[4] === JMP;
        const apply2 = () => {
          const want2 = ours();
          if (want2 === patched) return;
          Memory.patchCode(at.add(4), 1, (code) => code.writeU8(want2 ? JMP : JNE));
          patched = want2;
          wlog(`${ts()} scoreboss: ${want2 ? "our server - score-dungeon bosses fight locally" : "Square's servers - score-dungeon bosses use the battle server again"}`);
        };
        if (ON0.serverfights === true) {
          if (patched) {
            Memory.patchCode(at.add(4), 1, (code) => code.writeU8(JNE));
            patched = false;
            wlog(`${ts()} scoreboss: probe-serverfights on - our jmp from an earlier load put back to jne`);
          }
        } else {
          apply2();
          setInterval(apply2, 2e3);
          wlog(`scoreboss: ready (our server now: ${patched})`);
        }
      } catch (e) {
        wlog(`! scoreboss: ${e}`);
      }
      try {
        const HOSTS_T = (() => {
          try {
            const k = Process.getModuleByName("kernel32.dll").path;
            return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts";
          } catch (e) {
            return "C:\\Windows\\System32\\drivers\\etc\\hosts";
          }
        })();
        const onOurServer = () => {
          try {
            return File.readAllText(HOSTS_T).split(/\r?\n/).some((l) => !/^\s*#/.test(l) && l.includes("# ec_server") && l.includes("game-q74z3cyn.app.gl.ffviiec.com"));
          } catch (e) {
            wlog(`! title: hosts unreadable (${e})`);
            return false;
          }
        };
        Interceptor.attach(img.class("Command.TitleSceneBehaviour").method("FindDisplayTitleIndex", 0).virtualAddress, {
          onLeave(r) {
            const i = r.toInt32();
            if (i !== 0 && onOurServer()) {
              r.replace(ptr(0));
              wlog(`${ts()} title: slot ${i} -> 0 (standard title, our server)`);
            }
          }
        });
        wlog("title: hook installed");
      } catch (e) {
        wlog(`! title hook: ${e}`);
      }
      try {
        const EV_IDS = [2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 3001, 3002, 3003, 3004, 3005, 3006, 3008, 3009, 3010, 3011, 3012, 3013, 3014, 3015, 3016, 3017, 3018, 3019, 3020, 3022, 3023, 3024, 3025, 3026, 3027, 3028, 3029, 3030, 3031, 3032, 3033, 3034, 3035, 3036, 3037, 3038, 3039, 3040, 3041, 3042, 3043, 3044, 3045, 3046, 3047, 3048, 3049, 3050, 3051, 3052, 3053, 3054, 5002, 5003, 5005, 5006, 5007, 5008, 5010, 5012, 5013, 5016, 5018, 5019, 5022, 5024, 5027, 5030, 5031, 5032, 5034, 7001, 7002, 7003, 7004, 7005, 7006, 7007, 7008, 7009, 7010, 7011, 7012, 7013, 7014, 8001, 8002, 8003, 8004, 9001, 9002, 9003, 9004, 9005, 9006, 9007, 9008, 9009, 9010, 9011, 9012, 9013, 9014, 9015, 9016, 9017, 9018, 9019, 9020, 9021, 9022, 9023, 9024, 9025, 9026, 9027, 9124, 9900, 9901, 9902, 9903, 9904, 9905, 9906, 9907, 9908, 11001, 11002, 11003, 11004, 12001, 12002, 12003, 12004, 12005, 12006, 12007, 12008, 12009, 12010, 12011, 12012, 12013, 12014, 12015, 12016, 12017, 13001, 13002, 13005, 13006, 13007, 13009, 13010, 13011, 13012, 13013, 13014, 14001, 14002, 14003, 14004, 14005, 14006, 14007, 14008, 14009, 14010, 14011, 14012, 14013, 14014, 14015, 14016, 14017, 14018, 14019, 14020, 14021, 15001, 15002, 15003];
        const AREA_IDS = [2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 3001, 3002, 3003, 3004, 3005, 3006, 3008, 3009, 3010, 3011, 3012, 3013, 3014, 3015, 3016, 3018, 3019, 3022, 3023, 3024, 3026, 5002, 5003, 5005, 5006, 5007, 5008, 5010, 5012, 5013, 5016, 5018, 5019, 5022, 5024, 5027, 5030, 5031, 5032, 5034, 13001, 13002, 13005, 13006, 14001, 14002, 14003, 14004, 14005, 14006, 14007, 14008, 14009, 14010, 14011, 14012, 14013, 14015, 14016, 14017, 14018, 14019, 14020, 14021, 130071, 130072, 130091, 130092, 130101, 130102, 130111, 130112, 130121, 130122, 130131, 130132, 130141, 800101, 800102, 800201, 800202, 800301, 800302, 800401, 800402, 1100101, 1100102, 1100201, 1100202, 1100301, 1100302, 1200111, 1200112, 1200121, 1200122, 1200211, 1200212, 1200221, 1200222, 1200311, 1200312, 1200321, 1200322, 1200411, 1200412, 1200421, 1200422, 1200511, 1200512, 1200521, 1200522, 1200611, 1200612, 1200621, 1200622, 1200711, 1200712, 1200721, 1200722, 1200811, 1200812, 1200821, 1200822, 1200911, 1200912, 1200921, 1200922, 1201011, 1201012, 1201021, 1201022, 1201111, 1201112, 1201121, 1201122, 1201211, 1201212, 1201221, 1201222, 1201311, 1201321, 1201411, 1201421, 1201511, 1201521, 1201611, 1201621, 1201711, 1201721, 1500111, 1500112, 1500211, 1500212, 1500311, 1500312, 3017011, 3017012, 3017021, 3017022, 3017023, 3020011, 3020012, 3025011, 3025012, 3027011, 3027012, 3028011, 3028023, 3028024, 3028025, 3029011, 3029012, 3030011, 3030012, 3030021, 3030022, 3030023, 3031011, 3031012, 3032101, 3033011, 3033012, 3033013, 3033014, 3033015, 3033016, 3033017, 3033018, 3033019, 3033020, 3034011, 3034012, 3035011, 3035012, 3036011, 3036012, 3037011, 3038011, 3038012, 3038021, 3039011, 3039012, 3040011, 3040012, 3041011, 3041012, 3042011, 3042012, 3043101, 3043102, 3043103, 3043104, 3045101, 3045102, 3045103, 3045104, 3046101, 3046102, 3046103, 3047011, 3047012, 3048011, 3049101, 3050011, 3050012, 3052011, 3053011, 3054101, 3054102, 11004011, 11004012, 14014001, 14014101, 14014201, 14014301, 14014401, 14014501, 14014601, 30080301, 70010101, 70020101, 70030101, 70040101, 70050101, 70060101, 70070101, 70080101, 70090101];
        const HOSTS_E = (() => {
          try {
            const k = Process.getModuleByName("kernel32.dll").path;
            return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts";
          } catch (e) {
            return "C:\\Windows\\System32\\drivers\\etc\\hosts";
          }
        })();
        const eOurServer = () => {
          try {
            return File.readAllText(HOSTS_E).split(/\r?\n/).some((l) => !/^\s*#/.test(l) && l.includes("# ec_server") && l.includes("game-q74z3cyn.app.gl.ffviiec.com"));
          } catch (e) {
            return false;
          }
        };
        const osp = img.class("Command.Save.OutGameSaveParameter");
        let eSeeded = false;
        let eAskAt = 0, eAns = false;
        const eOurServerCached = () => {
          const t = Date.now();
          if (t - eAskAt > 5e3) {
            eAskAt = t;
            eAns = eOurServer();
          }
          return eAns;
        };
        Interceptor.attach(osp.method("GetOrCreate", 0).virtualAddress, {
          onLeave(r) {
            if (eSeeded || r.isNull() || !eOurServerCached()) return;
            eSeeded = true;
            try {
              const o = new Il2Cpp.Object(r);
              let a = 0, b = 0;
              for (const id of EV_IDS) {
                if (o.method("AddFirstOpenedEventBaseId", 1).invoke(id)) a++;
              }
              for (const id of AREA_IDS) {
                if (o.method("AddIsPlayedUnlockAnimationEventSoloAreaId", 1).invoke(id)) b++;
              }
              o.method("set_ShowAnnouncementInHomeTop", 1).invoke(false);
              o.method("SaveIfDirty", 0).invoke();
              wlog(`${ts()} [eventskip] ${a} events + ${b} areas newly marked as seen, home notices popup off`);
            } catch (e) {
              wlog(`! eventskip seed: ${e}`);
            }
          }
        });
        wlog("eventskip: hook installed");
      } catch (e) {
        wlog(`! eventskip hooks: ${e}`);
      }
      let curMulti = false, curBs = null, lastMode = -1;
      let curLocal = false;
      const battleMode = () => {
        try {
          return curBs ? curBs.add(272).readU32() : 0;
        } catch (e) {
          return 0;
        }
      };
      const CONVERTED = /* @__PURE__ */ new Set([11, 12, 13, 14, 15, 16, 17, 15001101, 15001102, 15001103, 15001104, 15001105, 15001106, 15002101, 15002102, 15002103, 15002104, 15002105, 15002106, 15003101, 15003102, 15003103, 15003104, 15003105, 15003106, 52002113, 52003113, 52005012, 52005013, 52006013, 52007115, 52008115, 52009115, 52009116, 52010115, 52012115, 52013115, 52014115, 52014116, 52015108, 52015109, 52015110, 52016115, 52017115, 52017116, 52018115, 52019115, 52020115, 52020116, 52022115, 52023114, 52023115, 52024109, 52025109, 52025110, 52026109, 52026110, 52027109, 52028109, 52028110, 52029109, 52029110, 52030109, 52031101, 52031102, 52032109, 52033109, 52033110, 52034109, 52035109, 52035110, 52035111, 52035112, 52036109, 52036110, 52037101, 52037102, 52037103, 52037104, 52037105, 52037106, 52037107, 52037108, 52037109, 52037110, 52037111, 52037112, 53005113, 58001201, 58001202, 58001203, 58001204, 58001205, 58001206, 58001207, 58001208, 58002201, 58002202, 58002203, 58002204, 58002205, 58002206, 58002207, 58002208, 58002209, 58002210, 58002211, 58003201, 58003202, 58003203, 58003204, 58003205, 58003206, 58003207, 58003208, 58004201, 58004202, 58004203, 58004204, 58004205, 58004206, 58004207, 58004208, 58004209, 58004210, 58004211, 59001001, 59001002, 59001003, 59001004, 59001005, 59002001, 59002002, 59002003, 59002004, 59002005, 59003001, 59003002, 59003003, 59003004, 59003005, 59004001, 59004002, 59004003, 59004004, 59004005, 59005001, 59005002, 59005003, 59005004, 59005005, 59006001, 59006002, 59006003, 59006004, 59006005, 59007001, 59007002, 59007003, 59007004, 59007005, 59008001, 59008002, 59008003, 59008004, 59008005, 59008006, 59009001, 59009002, 59009003, 59009004, 59009005, 59009006, 59010001, 59010002, 59010003, 59010004, 59010005, 59010006, 59011001, 59011002, 59011003, 59011004, 59011005, 59011006, 59012001, 59012002, 59012003, 59012004, 59012005, 59012006, 59013001, 59013002, 59013003, 59013004, 59013005, 59013006, 59014001, 59014002, 59014003, 59014004, 59014005, 59014006, 59015001, 59015002, 59015003, 59015004, 59015005, 59015006, 59016001, 59016002, 59016003, 59016004, 59016005, 59016006, 59017001, 59017002, 59017003, 59017004, 59017005, 59017006, 59018001, 59018002, 59018003, 59018004, 59018005, 59018006, 59019001, 59019002, 59019003, 59019004, 59019005, 59019006, 59020001, 59020002, 59020003, 59020004, 59020005, 59020006, 59021001, 59021002, 59021003, 59021004, 59021005, 59021006, 59022001, 59022002, 59022003, 59022004, 59022005, 59022006, 59023001, 59023002, 59023003, 59023004, 59023005, 59023006, 59024001, 59024002, 59024003, 59024004, 59024005, 59024006, 59025001, 59025002, 59025003, 59025004, 59025005, 59025006, 59026001, 59026002, 59026003, 59026004, 59026005, 59026006, 59027001, 59027002, 59027003, 59027004, 59027005, 59027006, 62001001, 62001002, 62002001, 62002002, 62003001, 62003002, 62004001, 62004002, 62005001, 62005002, 62006001, 62006002, 62007001, 62007002, 62008001, 62008002, 62009001, 62009002, 62010001, 62010002, 62011001, 62011002, 62012001, 62012002, 62013001, 62014001, 62015001, 62016001, 62017001]);
      const battleRes = () => {
        try {
          return curBs ? curBs.add(320).readS64().toNumber() : 0;
        } catch (e) {
          return 0;
        }
      };
      const realSolo = () => {
        if (curMulti) return false;
        const m = battleMode(), r = battleRes(), conv = CONVERTED.has(r), k = m * 2 + (conv ? 1 : 0);
        if (k !== lastMode) {
          lastMode = k;
          wlog(`${ts()} battle mode ${m}, battle ${r}${conv ? " (converted server battle)" : ""} -> speed-ups ${m === 0 && !conv ? "on (real solo)" : "off"}`);
        }
        return m === 0 && !conv;
      };
      globalThis.ffecRealSolo = realSolo;
      const bs = img.class("Command.Battle.BattleSystem");
      const setup = bs.methods.find((m) => m.name === "Setup" && m.parameterCount === 13);
      if (setup) Interceptor.attach(setup.virtualAddress, {
        onEnter(a) {
          try {
            curBs = a[0];
            curMulti = (a[2].toUInt32() & 255) !== 0;
            curLocal = (a[1].toUInt32() & 255) !== 0 && !curMulti && (a[3].toUInt32() & 255) === 0;
            wlog(`${ts()} battle setup: isMulti=${curMulti} local=${curLocal}`);
          } catch (e) {
            wlog(`! Setup: ${e}`);
          }
        }
      });
      const skipSolo = () => realSolo() || !curMulti && curLocal;
      const lbOn = () => feat.limitbreaks && skipSolo();
      const enemyOn = () => feat.enemy && !curMulti;
      const enemySkillOn = () => feat.enemyskills && skipSolo();
      const skc = img.class("Command.Battle.CutsceneSkipperPresenter");
      let skipper = null, shown = false;
      Interceptor.attach(skc.method("Awake").virtualAddress, { onEnter(a) {
        skipper = new Il2Cpp.Object(a[0]);
      } });
      Interceptor.attach(skc.method("OnDestroy").virtualAddress, { onEnter() {
        skipper = null;
        shown = false;
      } });
      const showBtn = (on) => {
        if (!skipper || shown === on) return;
        try {
          skipper.method(on ? "Begin" : "End").invoke();
          shown = on;
          if (on) {
            skipper.field("_skipButtonDisplaySec").value = 600;
            const none = Il2Cpp.corlib.class("System.Threading.CancellationToken").method("get_None").invoke();
            skipper.method("<Awake>b__14_0").invoke(none);
          }
        } catch (e) {
          wlog(`! skipper ${on ? "Begin" : "End"}: ${e}`);
        }
      };
      const live = /* @__PURE__ */ new Set();
      const boss = /* @__PURE__ */ new Set();
      let base = 1, skipping = false;
      const ENEMY_SKILL_SPEED = 1.3;
      const anyLive = () => lbOn() && live.size > 0 || enemySkillOn() && boss.size > 0;
      const apply = (why) => {
        const sp = lbOn() && live.size > 0 ? feat.speed : ENEMY_SKILL_SPEED;
        const want2 = !anyLive() ? base : base * (skipping ? sp : 1);
        if (getTS() !== want2) {
          setTS(want2);
          wlog(`${ts()} speed ${want2} (${why})`);
        }
      };
      const sse = img.class("Command.Battle.SpecialSkillCommandEntity");
      const onSSE = (name, fn) => {
        const m = sse.methods.find((x) => x.name === name && x.parameterCount === 0);
        Interceptor.attach(m.virtualAddress, { onEnter(a) {
          try {
            fn(a[0].toString());
          } catch (e) {
            wlog(`! ${name}: ${e}`);
          }
        } });
      };
      const done = (s) => {
        if (!live.delete(s)) return;
        if (live.size === 0 && boss.size === 0) {
          skipping = false;
          showBtn(false);
        }
        apply("LB done");
      };
      const doSkip = () => {
        if (!anyLive() || skipping) return;
        skipping = true;
        apply("SKIP");
      };
      lazy2("lbskip", ON0.limitbreaks || ON0.enemyskills || ON0.battleautoskip, () => feat.limitbreaks || feat.enemyskills || feat.battleautoskip, () => {
        onSSE("OnStartForLimitBreak", (s) => {
          if (live.size === 0 && boss.size === 0) base = getTS();
          live.add(s);
          skipping = false;
          apply("LB start");
          if (!lbOn()) return;
          if (shown) showBtn(false);
          showBtn(true);
        });
        try {
          const bsk = img.class("Command.Battle.BossSkillCommandEntity");
          const bm = (name) => bsk.methods.find((x) => x.name === name && x.parameterCount === 0);
          const bdone = (s, why) => {
            if (!boss.delete(s)) return;
            if (live.size === 0 && boss.size === 0) {
              skipping = false;
              showBtn(false);
            }
            apply(why);
          };
          Interceptor.attach(bm("OnStart").virtualAddress, { onEnter(a) {
            try {
              const s = a[0].toString();
              if (live.size === 0 && boss.size === 0) base = getTS();
              boss.add(s);
              skipping = false;
              apply("boss skill start");
              wlog(`${ts()} boss skill start (enemyskills=${enemySkillOn()})`);
              if (!enemySkillOn()) return;
              boss.video = false;
              setTimeout(() => Il2Cpp.perform(() => {
                try {
                  if (!boss.has(s) || boss.video || !enemySkillOn()) return;
                  if (shown) showBtn(false);
                  showBtn(true);
                } catch (e) {
                  wlog(`! boss show: ${e}`);
                }
              }, "main"), 250);
            } catch (e) {
              wlog(`! boss OnStart: ${e}`);
            }
          } });
          for (const n of ["OnFinish", "OnDispose"]) {
            const m = bm(n);
            if (m) Interceptor.attach(m.virtualAddress, { onEnter(a) {
              try {
                bdone(a[0].toString(), `boss skill ${n}`);
              } catch (e) {
                wlog(`! boss ${n}: ${e}`);
              }
            } });
          }
          wlog("boss: hooks installed");
        } catch (e) {
          wlog(`! boss hooks: ${e}`);
        }
        onSSE("OnFinish", (s) => done(s));
        onSSE("OnDispose", (s) => done(s));
        Interceptor.attach(skc.method("<Awake>b__14_1").virtualAddress, { onEnter() {
          doSkip();
        } });
        bs.method("SkipCutscene").implementation = function() {
          if (anyLive()) {
            doSkip();
            return;
          }
          return this.method("SkipCutscene").invoke();
        };
      });
      Interceptor.attach(img.class("Command.Battle.LimitBreakManager").method("OnDestroyInternal").virtualAddress, {
        onEnter() {
          live.clear();
          boss.clear();
          skipping = false;
          shown = false;
          base = 1;
          curMulti = false;
          curLocal = false;
          curBs = null;
          lastMode = -1;
          setTS(1);
        }
      });
      const introOn = () => feat.intro && !curMulti;
      const INTRO_DELAY_MS = 500;
      lazy2("intro", ON0.intro, () => feat.intro, () => {
        try {
          let bsys = null, introPending = false, csName = "";
          Interceptor.attach(bs.method("PlayCutsceneAsyncInternal", 9).virtualAddress, { onEnter(a) {
            try {
              bsys = new Il2Cpp.Object(a[0]);
              csName = a[2].isNull() ? "" : new Il2Cpp.String(a[2]).content || "";
              introPending = introOn() && csName.includes("enter");
            } catch (e) {
              wlog(`! intro name: ${e}`);
            }
          } });
          const csCls = img.class("Command.Cutscene.Cutscene");
          Interceptor.attach(csCls.method("OnPlayableDirectorPlayed", 1).virtualAddress, { onEnter(a) {
            if (!introPending || !bsys) return;
            try {
              const k = new Il2Cpp.Object(a[0]).class;
              if (!k.handle.equals(csCls.handle) && !k.isSubclassOf(csCls, false)) return;
            } catch (e) {
              return;
            }
            introPending = false;
            const o = bsys, n = csName;
            setTimeout(() => Il2Cpp.perform(() => {
              try {
                o.method("SkipCutscene", 0).invoke();
                wlog(`${ts()} intro skipped: ${n}`);
              } catch (e) {
                wlog(`! intro skip: ${e}`);
              }
            }, "main"), INTRO_DELAY_MS);
          } });
          wlog("intro: hooks installed");
        } catch (e) {
          wlog(`! intro hooks: ${e}`);
        }
      });
      lazy2("cursor", ON0.cursor, () => feat.cursor === true, () => {
        try {
          let cbytes = null;
          if (feat.cursor) {
            try {
              cbytes = File.readAllBytes(GAMEDIR + "\\ffec-cursor.png");
            } catch (e) {
            }
          }
          if (!feat.cursor) wlog("cursor: off - game default");
          else if (!cbytes) wlog("cursor: on, but no ffec-cursor.png - game default");
          else setTimeout(() => Il2Cpp.perform(() => {
            try {
              const core = Il2Cpp.domain.assembly("UnityEngine.CoreModule").image;
              const tex = core.class("UnityEngine.Texture2D").alloc();
              tex.method(".ctor", 2).invoke(2, 2);
              const arr = Il2Cpp.array(Il2Cpp.corlib.class("System.Byte"), Array.from(new Uint8Array(cbytes)));
              const ok = Il2Cpp.domain.assembly("UnityEngine.ImageConversionModule").image.class("UnityEngine.ImageConversion").method("LoadImage", 2).invoke(tex, arr);
              const w = tex.method("get_width").invoke(), h = tex.method("get_height").invoke();
              const vec = core.class("UnityEngine.Vector2").alloc().unbox();
              vec.field("x").value = 10 * w / 32;
              vec.field("y").value = 0;
              core.class("UnityEngine.Cursor").method("SetCursor", 3).invoke(tex, vec, 0);
              wlog(`${ts()} cursor: ffec-cursor.png ${w}x${h} set (loaded=${ok}, hotspot ${10 * w / 32},0)`);
            } catch (e) {
              wlog(`! cursor: ${e}`);
            }
          }, "main"), 3e3);
        } catch (e) {
          wlog(`! cursor setup: ${e}`);
        }
      });
      const BTN = 1;
      const mp = img.class("Command.MoviePlayer");
      const UNLOCK_CALLERS = [[59745728, 59752520, "new limit break", "unlockskip"], [25093840, 25098160, "new outfit", "drawmovieskip"]];
      const TIMELINE_MOVIE = [13758448, 13759440, "draw weapon", "drawmovieskip"];
      let gaBase = null;
      try {
        gaBase = Process.getModuleByName("GameAssembly.dll").base;
      } catch (e) {
        wlog(`! unlockskip: ${e}`);
      }
      let unlockArmed = "";
      const outsideBattle = (ctx, args, name, skip, delay, btn, order) => {
        let rva = -1, who = null;
        try {
          rva = ctx.returnAddress.sub(gaBase).toUInt32();
          who = UNLOCK_CALLERS.find((c) => rva >= c[0] && rva < c[1]) || (drawScene && rva >= TIMELINE_MOVIE[0] && rva < TIMELINE_MOVIE[1] ? TIMELINE_MOVIE : null);
        } catch (e) {
        }
        if (!who || feat[who[3]] !== true) {
          wlog(`${ts()} movie ${name} outside battle - left alone (caller 0x${rva.toString(16)}${who ? `, ${who[2]}, option off` : ""})`);
          return;
        }
        args[skip] = ptr(1);
        args[btn] = ptr(BTN);
        args[delay] = ptr(0);
        let note = "input not blocked";
        try {
          const ib = img.class("Command.InputBlocker");
          if (ib.method("get_Blocking", 0).invoke()) {
            const blocker = ib.parent.method("get_Instance", 0).invoke();
            const bo = blocker.method("get_SortingOrder", 0).invoke();
            const asked = args[order].toInt32();
            const now = asked >= 0 ? asked : new Il2Cpp.Object(args[0]).field("_defaultSortOrder").value;
            if (now <= bo) {
              args[order] = ptr(bo + 1);
              note = `input blocked at order ${bo}: movie canvas ${now} -> ${bo + 1}`;
            } else note = `input blocked at order ${bo}, movie canvas already ${now}`;
          }
        } catch (e) {
          note = `! input-block check: ${e}`;
        }
        unlockArmed = who[2];
        wlog(`${ts()} unlockskip: ${who[2]} movie - skip button added (${note})`);
      };
      const flip = (name, skip, delay, btn, order) => {
        Interceptor.attach(mp.method(name).virtualAddress, {
          onEnter(args) {
            const s = args[skip].toUInt32() & 255;
            if (s !== 0) return;
            if (!skipper) {
              outsideBattle(this, args, name, skip, delay, btn, order);
              return;
            }
            if (!enemyOn()) return;
            args[skip] = ptr(1);
            args[btn] = ptr(BTN);
            args[delay] = ptr(0);
            wlog(`${ts()} movie ${name} in battle - skip button added`);
            if (boss.size > 0) boss.video = true;
            if (boss.size > 0 && shown) {
              showBtn(false);
              wlog(`${ts()} boss skill video has its own skip button - speed-up button hidden (no double skip)`);
            }
          }
        });
      };
      lazy2("movieskip", ON0.enemy || ON0.unlockskip || ON0.drawmovieskip, () => feat.enemy || feat.unlockskip || feat.drawmovieskip, () => {
        ensureDrawScene();
        flip("PlayAsync", 8, 9, 12, 5);
        flip("PlayPreparedMovieAsync", 6, 7, 10, 3);
        try {
          Interceptor.attach(mp.method("ExecuteSkipAsync", 2).virtualAddress, { onEnter() {
            if (!unlockArmed) return;
            wlog(`${ts()} unlockskip: ${unlockArmed} movie - skip pressed`);
            unlockArmed = "";
          } });
        } catch (e) {
          wlog(`! unlockskip skip hook: ${e}`);
        }
      });
      const TEXT_X = 3;
      let btalkUntil = 0;
      let ttLast = 0;
      const tdiv = () => btalkUntil > Date.now() ? 30 : feat.text ? TEXT_X : 1;
      lazy2("text", ON0.text || ON0.storyskip, () => feat.text || feat.storyskip, () => {
        try {
          const tt = img.class("Command.Novel.TextTyper");
          const trec = /* @__PURE__ */ new Map();
          const recOf = (o) => {
            const k = o.handle.toString();
            let r = trec.get(k);
            if (!r) {
              r = {};
              trec.set(k, r);
            }
            return r;
          };
          const FIELDS = [["SetTypeSpeed", "_typeSpeed"], ["SetDefaultTypeSpeed", "_defaultTypeSpeed"], ["SetNewLineWaitSec", "_newLineWaitSec"]];
          const ttK = tt.handle;
          for (const [setter, field] of FIELDS) {
            const off = tt.field(field).offset;
            Interceptor.attach(tt.method(setter, 1).virtualAddress, {
              onEnter(a) {
                this.o = a[0];
              },
              onLeave() {
                try {
                  const p = this.o;
                  if (p.isNull() || !p.readPointer().equals(ttK)) return;
                  const v = p.add(off).readFloat(), d = tdiv();
                  recOf(new Il2Cpp.Object(p))[field] = [v, d];
                  if (d !== 1) p.add(off).writeFloat(v / d);
                } catch (e) {
                  wlog(`! text ${setter}: ${e}`);
                }
              }
            });
          }
          const ensure = (o) => {
            const r = recOf(o), d = tdiv();
            for (const [, field] of FIELDS) {
              const fl = o.field(field), v = fl.value;
              let e = r[field];
              if (!e || Math.abs(v - e[0] / e[1]) > 1e-6) e = r[field] = [v, 1];
              if (e[1] !== d) {
                fl.value = e[0] / d;
                e[1] = d;
              }
            }
          };
          for (const [name, n] of [["Play", 1], ["PlayAsync", 1], ["SetText", 2]])
            Interceptor.attach(tt.method(name, n).virtualAddress, { onEnter(a) {
              ttLast = Date.now();
              try {
                ensure(new Il2Cpp.Object(a[0]));
              } catch (e) {
                wlog(`! text ${name}: ${e}`);
              }
            } });
          wlog("text: TextTyper hooks installed");
        } catch (e) {
          wlog(`! text hooks: ${e}`);
        }
      });
      const SS_DELAY_MS = 400, SS_RETRY_MS = 250, SS_STEP_MS = 1700;
      lazy2("storyskip", ON0.storyskip || ON0.storychoice, () => feat.storyskip || feat.storychoice, () => {
        try {
          const shared = (c, up) => {
            let p = c;
            for (let i = 0; i < up; i++) p = p.parent;
            if (!p || !p.name.startsWith("SharedMonoBehaviour")) throw new Error(`${c.name}: SharedMonoBehaviour not ${up} up`);
            return p.method("get_Instance", 0);
          };
          const dsys = img.class("Command.Dungeon.DungeonSystem");
          const getPlayer = shared(img.class("Command.Lua.Dungeon.DungeonLuaPlayer"), 2);
          const getHud = shared(img.class("Command.Dungeon.HUD"), 1);
          const getMovie = shared(img.class("Command.MoviePlayer"), 1);
          const O_TYPE = dsys.field("<DungeonType>k__BackingField").offset, O_SKIP = dsys.field("_enableSkip").offset;
          let O_VAL = -1;
          const one = (g) => {
            let o = g.invoke();
            if (o instanceof NativePointer) o = new Il2Cpp.Object(o);
            return o && !o.isNull() ? o : null;
          };
          let ssSince = 0, ssLast = 0, ssDone = "", ssWhy = "", ssErrs = 0, ssKey = "", ssKeyAt = 0;
          const note = (s) => {
            if (s !== ssWhy) {
              ssWhy = s;
              wlog(`${ts()} storyskip: ${s}`);
            }
          };
          const attempt = (s) => {
            const hud = one(getHud);
            if (!hud) return note("waiting: no dungeon HUD");
            if (hud.field("_isOpenModal").value) return note("waiting: a menu is open");
            const pres = hud.field("_menuButtonPresenter").value;
            if (pres.isNull()) return note("waiting: no menu buttons");
            const view = pres.field("_view").value;
            if (view.isNull()) return note("waiting: no menu buttons view");
            if (!view.field("<IsDisplayStoryButtons>k__BackingField").value) return note("not offered: the story buttons are hidden");
            const mv = one(getMovie);
            if (mv && mv.method("get_IsExecuting", 0).invoke()) {
              new Il2Cpp.Object(s).method("SetStorySkip", 1).invoke(true);
              mv.method("Stop", 0).invoke();
              ssWhy = "";
              wlog(`${ts()} storyskip: movie stopped`);
              return;
            }
            const p = one(getPlayer);
            if (!p) return note("waiting: no scene player");
            const an = p.field("<CurrentAssetName>k__BackingField").value;
            const key = `${an.isNull() ? "?" : an.content} #${p.field("<CurrentExecuteIndex>k__BackingField").value}`;
            if (key === ssDone) return;
            if (p.field("_executingSkip").value) return;
            if (!p.method("get_IsExecuting", 0).invoke()) return note(`waiting: ${key} is not running`);
            const now = Date.now();
            if (key !== ssKey) {
              ssKey = key;
              ssKeyAt = now;
            }
            let btn = view.method("get_StorySkipButton", 0).invoke();
            if (btn instanceof NativePointer) btn = btn.isNull() ? null : new Il2Cpp.Object(btn);
            if (!btn || btn.isNull() || !btn.method("get_isActiveAndEnabled", 0).invoke() || !btn.method("get_IsEnabled", 0).invoke()) return note(`waiting: ${key} - the SKIP button cannot be pressed yet`);
            if (ttLast < ssKeyAt && now - ssKeyAt < SS_STEP_MS) return note(`waiting: ${key} has not started (no text yet)`);
            new Il2Cpp.Object(s).method("SetStorySkip", 1).invoke(true);
            const ok = p.method("Skip", 0).invoke();
            if (!ok) return note(`${key}: the game refused the skip`);
            ssWhy = "";
            ssDone = key;
            wlog(`${ts()} storyskip: ${key} skipped (${now - ssKeyAt} ms into the step, text ${ttLast >= ssKeyAt ? "seen" : "never"})`);
          };
          Interceptor.attach(dsys.method("Update", 0).virtualAddress, { onEnter(a) {
            if (!feat.storyskip) {
              ssSince = 0;
              return;
            }
            try {
              const s = a[0], t = s.add(O_TYPE).readS32();
              if (t !== 1 && t !== -2 && t !== -3) {
                ssSince = 0;
                return;
              }
              const rp = s.add(O_SKIP).readPointer();
              if (rp.isNull()) {
                ssSince = 0;
                return;
              }
              if (O_VAL < 0) O_VAL = new Il2Cpp.Object(rp).class.field("value").offset;
              if (rp.add(O_VAL).readU8() === 0) {
                ssSince = 0;
                ssDone = "";
                ssWhy = "";
                return;
              }
              const now = Date.now();
              if (!ssSince) ssSince = now;
              if (now - ssSince < SS_DELAY_MS || now - ssLast < SS_RETRY_MS) return;
              ssLast = now;
              attempt(s);
            } catch (e) {
              if (ssErrs++ < 5) wlog(`! storyskip: ${e}`);
            }
          } });
          try {
            const SEL_DELAY_MS = 500;
            const stw = img.class("Command.Dungeon.SelectionTalkWindow"), getDsys = shared(dsys, 1);
            let selWin = "", selAt = 0;
            Interceptor.attach(stw.method("<SelectionObservable>b__17_0", 1).virtualAddress, { onEnter(a) {
              selWin = a[0].toString();
              selAt = Date.now();
            } });
            Interceptor.attach(stw.method("Update", 0).virtualAddress, { onEnter(a) {
              if (!selWin || a[0].toString() !== selWin || Date.now() - selAt < SEL_DELAY_MS) return;
              selWin = "";
              if (!feat.storychoice) return;
              try {
                const d = one(getDsys);
                if (!d) return;
                const t = d.handle.add(O_TYPE).readS32();
                if (t !== 1 && t !== -2 && t !== -3) return;
                const arr = new Il2Cpp.Object(a[0]).field("_buttonInstances").value;
                if (!arr || arr.isNull()) return;
                const ok = [];
                for (let i = 0; i < arr.length; i++) {
                  const b = arr.get(i);
                  if (!b || b.isNull() || !b.method("get_IsActive", 0).invoke()) continue;
                  if (b.class.name !== "SelectionTalkButton") {
                    wlog(`${ts()} storychoice: choice window has a ${b.class.name} - left to the player`);
                    return;
                  }
                  const tb = b.method("get_ButtonTarget", 0).invoke();
                  if (!tb || tb.isNull() || tb.method("get_IsLocked", 0).invoke() || !tb.method("get_IsEnabled", 0).invoke()) continue;
                  ok.push(tb);
                }
                if (!ok.length) {
                  wlog(`${ts()} storychoice: choice window with no usable choice - left to the player`);
                  return;
                }
                const k = Math.floor(Math.random() * ok.length);
                ok[k].method("ForceTapSteamUICursor", 0).invoke();
                wlog(`${ts()} storychoice: choice ${k + 1} of ${ok.length} picked at random`);
              } catch (e) {
                wlog(`! storychoice: ${e}`);
              }
            } });
            wlog("storychoice: hooks installed");
          } catch (e) {
            wlog(`! storychoice hooks: ${e}`);
          }
          wlog("storyskip: hooks installed");
        } catch (e) {
          wlog(`! storyskip hooks: ${e}`);
        }
      });
      const BTALK_FIRST_MS = 60, BTALK_RETRY_MS = 120, BTALK_TRIES = 25, BTALK_ARM_TRIES = 6, BTALK_FAST_MS = 8e3;
      lazy2("battletalk", ON0.storyskip, () => feat.storyskip, () => {
        try {
          const btm = img.class("Command.Battle.BattleScreenTalkPrinterManager");
          btm.field("_waitInput");
          btm.method("<AwakeInternal>b__7_0", 1);
          const bdc0 = btm.nestedClasses.find((x) => x.name === "<>c__DisplayClass4_0");
          const bOn = () => feat.storyskip && !curMulti;
          let bmgr = null, bgen = 0, bline = 0, btaps = 0;
          const waiting = () => {
            const rp = bmgr.field("_waitInput").value;
            return !rp.isNull() && rp.method("get_Value", 0).invoke();
          };
          const step = (gen, n, tapped) => setTimeout(() => Il2Cpp.perform(() => {
            if (gen !== bgen || !bmgr) return;
            try {
              if (!skipper || !bOn()) return;
              if (!waiting()) {
                if (!tapped && n < BTALK_ARM_TRIES) return step(gen, n + 1, false);
                if (!tapped) wlog(`${ts()} storyskip: battle dialogue line ${bline} never waited - nothing sent`);
                return;
              }
              if (n >= BTALK_TRIES) return wlog(`${ts()} storyskip: battle dialogue line ${bline} still waiting after ${BTALK_TRIES} tries - left to the player`);
              btalkUntil = Date.now() + BTALK_FAST_MS;
              btaps++;
              bmgr.method("<AwakeInternal>b__7_0", 1).invoke(NULL);
              if (!tapped && bline <= 3) wlog(`${ts()} storyskip: battle dialogue line ${bline} waiting - tapped (check ${n})`);
              step(gen, n + 1, true);
            } catch (e) {
              wlog(`! battle dialogue tap: ${e}`);
            }
          }, "main"), n === 0 ? BTALK_FIRST_MS : BTALK_RETRY_MS);
          for (const [m, what] of [["PlayTalkAsync", "mid-battle"], ["PlayTimingTalkAsync", "wave start/end"]])
            Interceptor.attach(btm.method(m).virtualAddress, { onEnter(a) {
              if (!bOn()) return;
              try {
                bmgr = new Il2Cpp.Object(a[0]);
                bline = 0;
                btaps = 0;
                btalkUntil = Date.now() + BTALK_FAST_MS;
                wlog(`${ts()} storyskip: battle dialogue (${what}) - advancing by itself`);
              } catch (e) {
                wlog(`! battle dialogue start: ${e}`);
              }
            } });
          Interceptor.attach(bdc0.method("<TalkAsync>b__1", 1).virtualAddress, { onEnter(a) {
            if (!bOn() || !skipper) return;
            try {
              if (!bmgr) bmgr = new Il2Cpp.Object(a[0]).field("<>4__this").value;
              bline++;
              bgen++;
              btalkUntil = Date.now() + BTALK_FAST_MS;
              step(bgen, 0, false);
            } catch (e) {
              wlog(`! battle dialogue line: ${e}`);
            }
          } });
          wlog("storyskip: battle dialogue hooks installed (event driven)");
        } catch (e) {
          wlog(`! storyskip battle dialogue hooks: ${e}`);
        }
      });
      const MENU_X = 2, MENU_LOG_MAX = 80;
      lazy2("menuspeed", ON0.menuspeed, () => feat.menuspeed, () => {
        try {
          const ta = img.class("Command.Tween.TweenAnimator");
          const mOn = () => feat.menuspeed && !skipper;
          const seen = /* @__PURE__ */ new Set();
          const names = /* @__PURE__ */ new Map();
          const nameOf = (o) => {
            const k = o.handle.toString();
            let v = names.get(k);
            if (v !== void 0) return v;
            try {
              const s = o.method("get_gameObject").invoke().method("get_name").invoke();
              v = s.isNull() ? "?" : s.content;
            } catch (e) {
              v = "?";
            }
            if (names.size > 5e3) names.clear();
            names.set(k, v);
            return v;
          };
          const note = (k, msg) => {
            if (seen.size < MENU_LOG_MAX && !seen.has(k)) {
              seen.add(k);
              wlog(`${ts()} menuspeed: ${msg}`);
            }
          };
          let sped = 0;
          const onPlay = (a, loopArg) => {
            try {
              const o = new Il2Cpp.Object(a[0]);
              const ptr2 = a[0];
              const cur = ptr2.add(24).readFloat();
              const loop = loopArg !== null && (loopArg.toUInt32() & 255) !== 0 || ptr2.add(74).readU8() !== 0;
              if (!mOn() || loop) {
                if (cur === MENU_X) ptr2.add(24).writeFloat(1);
                if (feat.menuspeed && !skipper && loop) note("loop:" + nameOf(o), `left alone (looping): ${nameOf(o)}`);
                return;
              }
              if (cur !== 1 && cur !== MENU_X) {
                note("ts:" + nameOf(o), `left alone (game set its speed to ${cur}): ${nameOf(o)}`);
                return;
              }
              ptr2.add(24).writeFloat(MENU_X);
              sped++;
              note("tw:" + nameOf(o), `${MENU_X}x: ${nameOf(o)} (layer ${ptr2.add(56).readS32()}, ${ptr2.add(60).readFloat().toFixed(2)} s) [#${sped}]`);
            } catch (e) {
              wlog(`! menuspeed play: ${e}`);
            }
          };
          for (const m of ta.methods.filter((x) => x.name === "Play" || x.name === "Resume")) {
            const li = m.name === "Play" && m.parameterCount === 3 || m.name === "Resume" && m.parameterCount === 2 ? 2 : -1;
            Interceptor.attach(m.virtualAddress, { onEnter(a) {
              onPlay(a, li > 0 ? a[li] : null);
            } });
          }
          wlog("menuspeed: hooks installed");
          try {
            const pd = Il2Cpp.domain.assembly("UnityEngine.DirectorModule").image.class("UnityEngine.Playables.PlayableDirector");
            Interceptor.attach(pd.method("Play", 0).virtualAddress, { onEnter(a) {
              if (mOn()) {
                const n = nameOf(new Il2Cpp.Object(a[0]));
                note("pd:" + n, `not covered (Timeline): ${n}`);
              }
            } });
          } catch (e) {
            wlog(`! menuspeed timeline trace: ${e}`);
          }
        } catch (e) {
          wlog(`! menuspeed hooks: ${e}`);
        }
      });
      lazy2("drawskipall", ON0.drawskipall, () => feat.drawskipall, () => {
        try {
          const ga2 = Process.getModuleByName("GameAssembly.dll").base;
          const at = ga2.add(9889929);
          const ORIG = [65, 198, 70, 112, 0], NOP5 = [15, 31, 68, 0, 0];
          const now = () => Array.from(new Uint8Array(at.readByteArray(5)));
          const same = (a, b) => a.every((x, i) => x === b[i]);
          const pre = same(now(), NOP5);
          if (!pre && !same(now(), ORIG)) throw new Error(`unexpected bytes ${now().map((x) => x.toString(16)).join(" ")} - not game 4.0.0, left alone`);
          let patched = pre;
          const apply2 = () => {
            const want2 = feat.drawskipall === true;
            if (want2 === patched) return;
            Memory.patchCode(at, 5, (code) => code.writeByteArray(want2 ? NOP5 : ORIG));
            patched = want2;
            wlog(`${ts()} drawskipall: ${want2 ? "on - the draw's skip button now skips new weapons too" : "off - new weapons play again"}`);
          };
          apply2();
          setInterval(apply2, 1e3);
          wlog("drawskipall: ready");
        } catch (e) {
          wlog(`! drawskipall: ${e}`);
        }
      });
      lazy2("stampskip", ON0.stampskip, () => feat.stampskip, () => {
        try {
          const smp = img.class("Command.OutGame.Gacha.GachaStampAcquisitionMovieModalPresenter");
          const sk = smp.method("<SetEvent>b__21_0", 1);
          let skOrig = null;
          const skRepl = new NativeCallback(function(self, btn, mi) {
            if (feat.stampskip !== true) {
              skOrig(self, btn, mi);
              return;
            }
            try {
              const p = new Il2Cpp.Object(self);
              p.field("_movieScreen").value.method("SetSeekPosition", 1).invoke(0.985);
              p.field("_skipButton").value.method("SetDead", 2).invoke(true, false);
              wlog(`${ts()} stampskip: stamp sheet movie - skipped to the end`);
            } catch (e) {
              wlog(`! stamp skip: ${e} - game's own skip used`);
              skOrig(self, btn, mi);
            }
          }, "void", ["pointer", "pointer", "pointer"]);
          skOrig = new NativeFunction(Interceptor.replaceFast(sk.virtualAddress, skRepl), "void", ["pointer", "pointer", "pointer"]);
          wlog("drawskipall: stamp sheet skip hook installed");
        } catch (e) {
          wlog(`! drawskipall stamp hook: ${e}`);
        }
      });
      const STAMP_X = 3;
      lazy2("stampfast", ON0.stampfast, () => feat.stampfast, () => {
        try {
          const ssm = img.class("Command.OutGame.Gacha.GachaStampSheetModalPresenter");
          let stampFast = false;
          const back = (why) => {
            if (!stampFast) return;
            stampFast = false;
            setTS(1);
            wlog(`${ts()} stampfast: stamp sheet animation done (${why}) - speed back to 1x`);
          };
          Interceptor.attach(ssm.method("PlayAnimations").virtualAddress, { onEnter() {
            if (feat.stampfast !== true || skipper) return;
            stampFast = true;
            setTS(STAMP_X);
            wlog(`${ts()} stampfast: stamp sheet animation at ${STAMP_X}x`);
          } });
          Interceptor.attach(ssm.method("SetTapDead", 1).virtualAddress, { onEnter(a) {
            if ((a[1].toUInt32() & 255) === 0) back("tap enabled");
          } });
          Interceptor.attach(ssm.method("OnDestroy").virtualAddress, { onEnter() {
            back("sheet closed");
          } });
          wlog("stampfast: stamp sheet hooks installed");
        } catch (e) {
          wlog(`! menuspeed stamp sheet: ${e}`);
        }
      });
      lazy2("runbg", ON0.runbg, () => feat.runbg, () => {
        ensureDrawScene();
        try {
          const drawPopups = /* @__PURE__ */ new Set();
          for (const cn of ["GachaStampAcquisitionMovieModalPresenter", "GachaStampSheetModalPresenter"]) {
            try {
              const k = img.class("Command.OutGame.Gacha." + cn);
              Interceptor.attach(k.method("SetupAsync").virtualAddress, { onEnter(a) {
                drawPopups.add(a[1].toString());
              } });
              Interceptor.attach(k.method("OnDestroy").virtualAddress, { onEnter(a) {
                drawPopups.delete(a[0].toString());
              } });
            } catch (e) {
              wlog(`! runbg ${cn}: ${e}`);
            }
          }
          const keepDraw = () => feat.runbg === true && (drawScene || drawPopups.size > 0);
          Interceptor.attach(img.class("Command.Device").method("OnApplicationFocus", 1).virtualAddress, { onEnter(a) {
            if ((a[1].toUInt32() & 255) === 0 && keepDraw()) {
              a[1] = ptr(1);
              wlog(`${ts()} runbg: window lost focus during a draw - draw keeps playing`);
            }
          } });
          wlog("runbg: hook installed (draws only)");
        } catch (e) {
          wlog(`! runbg: ${e}`);
        }
      });
      const TAP_FIRST_MS = 350, TAP_AGAIN_MS = 1500, TAP_MAX = 2;
      lazy2("autotap", ON0.drawautotap || ON0.stampautotap || ON0.introautotap, () => feat.drawautotap || feat.stampautotap || feat.introautotap, () => {
        ensureDrawScene();
        try {
          const wft = img.class("Command.PlayableWaitForTapBehaviour");
          const waits = /* @__PURE__ */ new Map();
          const ga = Process.getModuleByName("GameAssembly.dll").base;
          const closures = /* @__PURE__ */ new Map();
          const capAt = ga.add(13766304), b2At = ga.add(13822560);
          const capOk = capAt.readByteArray(7) && Array.from(new Uint8Array(capAt.readByteArray(7))).join(",") === "137,67,24,72,139,86,16";
          const b2Ok = Array.from(new Uint8Array(b2At.readByteArray(6))).join(",") === "64,83,72,131,236,64";
          if (!capOk || !b2Ok) throw new Error(`unexpected bytes (capture ${capOk}, handler ${b2Ok}) - not game 4.0.0`);
          Interceptor.attach(capAt, function() {
            closures.set(this.context.rsi.toString(), this.context.rbx);
          });
          const tapHandler = new NativeFunction(b2At, "void", ["pointer", "uint8", "pointer"]);
          const press = (beh) => {
            const c = closures.get(beh.handle.toString());
            if (!c) return "no saved tap handler";
            tapHandler(c, 0, NULL);
            return "tapped";
          };
          const tapLater = (k, n) => setTimeout(() => Il2Cpp.perform(() => {
            const w = waits.get(k);
            if (!w || feat.drawautotap !== true || !drawScene) return;
            try {
              const r = press(new Il2Cpp.Object(ptr(k)));
              wlog(`${ts()} drawautotap: "Tap" ${r} (${n})`);
            } catch (e) {
              wlog(`! drawautotap: ${e}`);
            }
            if (n < TAP_MAX) tapLater(k, n + 1);
          }, "main"), n === 1 ? TAP_FIRST_MS : TAP_AGAIN_MS);
          let introName = "";
          Interceptor.attach(img.class("Command.OutGame.Gacha.GachaSceneBehaviour").method("GetMainCutSceneName").virtualAddress, { onLeave(r) {
            try {
              introName = new Il2Cpp.String(r).content || "";
            } catch (e) {
            }
          } });
          Interceptor.attach(wft.method("ProcessFrame", 3).virtualAddress, { onEnter(a) {
            const k = a[0].toString();
            if (feat.drawautotap !== true || !drawScene) return;
            if (waits.has(k)) return;
            waits.set(k, Date.now());
            tapLater(k, 1);
          } });
          Interceptor.attach(wft.method("OnPlayableDestroy", 1).virtualAddress, { onEnter(a) {
            waits.delete(a[0].toString());
            closures.delete(a[0].toString());
          } });
          try {
            const skAt = ga.add(13763895), skFn = ga.add(13822944);
            const skOk = Array.from(new Uint8Array(skAt.readByteArray(7))).join(",") === "72,139,13,250,147,42,7" && Array.from(new Uint8Array(skFn.readByteArray(6))).join(",") === "64,83,72,131,236,80";
            if (!skOk) throw new Error("unexpected bytes - not game 4.0.0");
            const skipHandler = new NativeFunction(skFn, "void", ["pointer", "uint8", "pointer"]);
            const live2 = /* @__PURE__ */ new Set();
            let introDir = "";
            Interceptor.attach(img.class("Command.OutGame.Gacha.GachaCutsceneMainBase").method("Setup", 1).virtualAddress, { onEnter(a) {
              try {
                introDir = new Il2Cpp.Object(a[0]).field("_playableDirector").value.handle.toString();
              } catch (e) {
                introDir = "";
              }
            } });
            const tts = img.class("Command.PlayableTapToSkipBehaviour");
            Interceptor.attach(tts.method("OnPlayableDestroy", 1).virtualAddress, { onEnter(a) {
              live2.delete(a[0].toString());
            } });
            Interceptor.attach(skAt, function() {
              if (feat.drawautotap !== true || !drawScene) return;
              const beh = this.context.rsi.toString(), c = this.context.rbx;
              live2.add(beh);
              setTimeout(() => Il2Cpp.perform(() => {
                if (!live2.has(beh) || feat.drawautotap !== true || !drawScene) return;
                try {
                  const dir = new Il2Cpp.Object(ptr(beh)).field("_director").value;
                  const dn = dir.method("get_gameObject").invoke().method("get_name").invoke().content || "?";
                  if (dir.handle.toString() === introDir) {
                    live2.delete(beh);
                    return;
                  }
                  const t0 = dir.method("get_time").invoke();
                  skipHandler(c, 0, NULL);
                  const t1 = dir.method("get_time").invoke();
                  wlog(`${ts()} drawautotap: "tap to skip" in ${dn} - jumped ${t0.toFixed(2)} -> ${t1.toFixed(2)}`);
                } catch (e) {
                  wlog(`! drawautotap skip: ${e}`);
                }
                live2.delete(beh);
              }, "main"), TAP_FIRST_MS);
            });
            wlog("drawautotap: tap-to-skip hooks installed");
          } catch (e) {
            wlog(`! drawautotap tap-to-skip: ${e}`);
          }
          try {
            const keyFn = ga.add(14270288);
            if (Array.from(new Uint8Array(keyFn.readByteArray(6))).join(",") !== "64,83,72,131,236,32") throw new Error("unexpected bytes - not game 4.0.0");
            const keyPress = new NativeFunction(keyFn, "void", ["pointer", "pointer", "pointer"]);
            const ssm = img.class("Command.OutGame.Gacha.GachaStampSheetModalPresenter");
            const sheets = /* @__PURE__ */ new Set();
            Interceptor.attach(ssm.method("OnDestroy").virtualAddress, { onEnter(a) {
              sheets.delete(a[0].toString());
            } });
            Interceptor.attach(ssm.method("SetTapDead", 1).virtualAddress, { onEnter(a) {
              if ((a[1].toUInt32() & 255) !== 0 || feat.stampautotap !== true) return;
              const me = a[0].toString();
              sheets.add(me);
              setTimeout(() => Il2Cpp.perform(() => {
                if (!sheets.has(me) || feat.stampautotap !== true) return;
                try {
                  const btn = new Il2Cpp.Object(ptr(me)).field("_view").value.field("_tapAreaButton").value;
                  if (btn.isNull()) {
                    wlog(`${ts()} drawautotap: stamp sheet - no tap area button`);
                    return;
                  }
                  keyPress(btn.handle, NULL, NULL);
                  wlog(`${ts()} drawautotap: stamp sheet "Tap" pressed`);
                } catch (e) {
                  wlog(`! drawautotap stamp sheet: ${e}`);
                }
              }, "main"), TAP_FIRST_MS);
            } });
            wlog("drawautotap: stamp sheet hook installed");
          } catch (e) {
            wlog(`! drawautotap stamp sheet: ${e}`);
          }
          try {
            const spb = img.class("Command.PlayableSpeedBehaviour");
            const seenSp = /* @__PURE__ */ new Map();
            Interceptor.attach(spb.method("ProcessFrame", 3).virtualAddress, { onEnter(a) {
              if (feat.introautotap !== true || !drawScene) return;
              const k = a[0].toString();
              let st = seenSp.get(k);
              try {
                const beh = new Il2Cpp.Object(a[0]);
                const dir = beh.field("_director").value;
                if (dir === null || dir.isNull()) return;
                const now = dir.method("get_time").invoke();
                if (!st) {
                  let slowAt = -1;
                  const ks = [];
                  const keys = beh.field("_speed").value.method("get_keys").invoke();
                  for (const kf of keys) {
                    const t = kf.field("m_Time").value, v = kf.field("m_Value").value;
                    ks.push(`${t.toFixed(2)}:${v.toFixed(2)}`);
                    if (slowAt < 0 && v < 0.5) slowAt = t;
                  }
                  st = { start: now, slowAt, done: false, at: 0 };
                  seenSp.set(k, st);
                  wlog(`${ts()} introautotap: slow-motion section at ${now.toFixed(2)}, curve [${ks.join(" ")}] - slows at +${slowAt.toFixed(2)}`);
                }
                if (st.done || st.slowAt < 0) return;
                if (now - st.start >= st.slowAt) {
                  a[0].add(48).writeU8(1);
                  st.done = true;
                  wlog(`${ts()} introautotap: standoff "Tap" at ${now.toFixed(2)} - back to normal speed`);
                }
              } catch (e) {
                wlog(`! introautotap: ${e}`);
                st && (st.done = true);
              }
            } });
            Interceptor.attach(spb.method("OnPlayableCreate", 1).virtualAddress, { onEnter(a) {
              seenSp.delete(a[0].toString());
            } });
            wlog("introautotap: hook installed");
          } catch (e) {
            wlog(`! introautotap: ${e}`);
          }
          wlog("drawautotap: hooks installed");
        } catch (e) {
          wlog(`! drawautotap hooks: ${e}`);
        }
      });
      const OUTFITS = [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24];
      const WEAPONS = [
        1,
        2,
        3,
        4,
        6,
        7,
        8,
        9,
        12,
        13,
        15,
        20,
        21,
        22,
        24,
        25,
        28,
        29,
        30,
        31,
        32,
        33,
        34,
        35,
        36,
        37,
        38,
        39,
        40,
        42,
        43,
        44,
        45,
        46,
        47,
        48,
        49,
        50,
        51,
        52,
        53,
        54,
        55
      ];
      const MATCH = {
        1: 1,
        3: 8,
        4: 20,
        5: 21,
        6: 22,
        7: 25,
        8: 28,
        9: 29,
        10: 31,
        11: 33,
        12: 36,
        13: 38,
        14: 39,
        16: 43,
        17: 1,
        18: 44,
        19: 48,
        20: 49,
        21: 50,
        22: 51,
        23: 55,
        24: 1
      };
      const CAST = {
        1: { o: "1:1 2:7 3:8 4:20 5:21 6:22 7:25 8:28 9:29 10:31 11:33 12:36 13:38 14:39 16:43 17:1 18:44 19:48 20:49 21:50 22:51 23:55 24:1", s: "skill_085" },
        2: { o: "1:1 2:1 3:17 4:18 6:33 7:35 8:38 9:42", s: "skill_068" },
        3: { o: "1:1 2:1 3:2 4:19 6:20 8:23 9:25 10:27 11:28 12:31 13:32 14:33 15:35 16:38 17:39 18:42 19:44 20:46 21:47 22:49 23:50 24:52 25:53 26:20 27:55", s: "skill_043" },
        4: { o: "1:1 2:7 3:1 4:14 5:15 6:17 7:20 8:19 9:22 10:23 11:25 12:28 13:29 14:31 15:33 16:34 17:37 18:38 19:39 20:40 21:42 22:43 23:46 25:48", s: "skill_087" },
        5: { o: "1:19 2:19 3:23 4:24 5:28 6:19 7:40 8:42 9:44 10:46", s: "skill_031" },
        6: { o: "1:1 2:5 3:2 4:14 5:15 6:19 8:26 9:28 10:30 11:33 12:35 13:36 14:38 15:39 16:40 17:41 19:46", s: "skill_042" },
        7: { o: "1:1 2:14 3:15 5:17 6:19 8:22 9:23 10:35", s: "skill_024" },
        8: { o: "1:17 2:3 3:12 4:13 5:15 6:16 7:22 8:24 9:27 10:1 11:30 12:32", s: "skill_035" },
        9: { o: "1:1 2:12 3:15 4:10 6:26 7:28", s: "skill_025" },
        20: { o: "1:1 2:1 4:9 5:11 6:3 7:12 8:14 9:18 10:19 11:20 12:23 13:31 14:32 15:34 16:38 18:42 19:1", s: "skill_038" },
        49: { o: "1:1 2:2 3:10 4:11 5:5 6:15 7:17 8:16 9:18 10:24 11:28 12:30 13:32 14:33 15:35 17:37 18:39 19:40 20:41 21:43", s: "skill_012" },
        50: { o: "1:1 2:8 3:11 4:12 5:13 6:16 7:20 8:30 9:31 10:32 11:34", s: "skill_018" },
        51: { o: "1:1 2:1 3:9 4:12 5:15 6:23 7:26 8:30 9:32", s: "skill_030" },
        52: { o: "1:1 2:1 4:13 5:16 6:20 7:21 8:22 9:25 10:29 11:31 12:34", s: "skill_019" },
        56: { o: "1:1 2:3 3:10 4:13 5:19 6:22 8:26 9:30", s: "skill_021" },
        60: { o: "1:1 2:7 3:5 4:10 5:12 7:14 8:1 9:1", s: "skill_018" }
      };
      const SCENE_BEATS = {
        timeline_gacha_000001: [26.867, 22.4],
        timeline_gacha_000002: [26.4, 22.4],
        timeline_gacha_000003: [26.6, 23.3],
        timeline_gacha_000004: [26.1, 23.3],
        timeline_gacha_000005: [28.1, 22.45],
        timeline_gacha_000006: [27.567, 22.45]
      };
      lazy2("drawoutfit", ON0.drawoutfit || ON0.drawcast, () => feat.drawoutfit || feat.drawcast, () => {
        try {
          const ga = Process.getModuleByName("GameAssembly.dll").base;
          const cmp = ga.add(9535248);
          const cb3 = new Uint8Array(cmp.readByteArray(3));
          if (!(cb3[0] === 131 && cb3[1] === 248 && cb3[2] === 1)) throw new Error("unexpected bytes at 0x917F10 - not game 4.0.0");
          const core = Il2Cpp.domain.assembly("UnityEngine.CoreModule").image;
          const p3 = (n) => String(n).padStart(3, "0");
          const pick = (a) => a[Math.floor(Math.random() * a.length)];
          const APM = img.class("Command.Data.AssetPathManager");
          const charPath = APM.method("GetCharacter3DAssetPath", 2), weapPath = APM.method("GetWeapon3DAssetPath", 2);
          const loadGeneric = img.class("Command.AssetManager").methods.find((m) => m.name === "LoadAssetAsync" && m.parameterCount === 2);
          const subGeneric = Il2Cpp.domain.assembly("UniRx").image.class("UniRx.ObservableExtensions").methods.find((m) => m.name === "Subscribe" && m.parameterCount === 2 && m.parameters[1].type.name.startsWith("System.Action"));
          const Action1 = Il2Cpp.corlib.class("System.Action`1");
          const instantiate = core.class("UnityEngine.Object").methods.find((m) => m.name === "Instantiate" && m.parameterCount === 3 && m.parameters[1].type.name === "UnityEngine.Transform" && m.parameters[2].type.name === "System.Boolean");
          const CAD = img.class("Command.Data.CharacterAssetData"), WAD = img.class("Command.Data.WeaponAssetData");
          const compsOf = (o, t) => o.method("GetComponentsInChildren", 2).overload("System.Type", "System.Boolean").bind(o).invoke(t, true);
          const nameOf = (t) => t.method("get_gameObject").invoke().method("get_name").invoke().content || "";
          const findDeep = (t, pred) => {
            const n = t.method("get_childCount").invoke();
            for (let i = 0; i < n; i++) {
              const c = t.method("GetChild").invoke(i);
              if (pred(nameOf(c))) return c;
              const d = findDeep(c, pred);
              if (d) return d;
            }
            return null;
          };
          let keep = [], gen = 0, outfit = 0, weapon = 0, prefab = null, wprefab = null, pend = null;
          const loadPrefab = (k, p, what, done2) => {
            const my = gen;
            const cb = Il2Cpp.delegate(Action1.inflate(k), (d) => {
              if (my !== gen) return;
              try {
                if (d.isNull()) {
                  wlog(`${ts()} drawoutfit: ${what} - asset data NULL`);
                  return;
                }
                done2(d.field("prefab").value.method("get_gameObject").invoke());
              } catch (e) {
                wlog(`! drawoutfit ${what}: ${e}`);
              }
            });
            keep.push(cb);
            subGeneric.inflate(k).invoke(loadGeneric.inflate(k).invoke(Il2Cpp.string(p), false), cb);
          };
          const weaponPathFor = (n) => {
            const a = weapPath.invoke(1, 1e3 + n).content || "";
            if (a.includes(`we001${p3(n)}`)) return a;
            const b = weapPath.invoke(1, n).content || "";
            return b.includes(`we001${p3(n)}`) ? b : "";
          };
          const AC = Il2Cpp.domain.assembly("UnityEngine.AnimationModule").image.class("UnityEngine.AnimationClip");
          const aTypeC = Il2Cpp.domain.assembly("UnityEngine.AnimationModule").image.class("UnityEngine.Animator").type.object;
          const rTypeC = core.class("UnityEngine.Renderer").type.object;
          const CPA = img.class("Command.Battle.CharacterPlayableAnimator");
          const opImplicit = new NativeFunction(core.class("UnityEngine.Object").method("op_Implicit", 1).virtualAddress, "bool", ["pointer", "pointer"]);
          const aliveU = (o) => {
            try {
              return !!o && !o.isNull() && !!opImplicit(o.handle, NULL);
            } catch (e) {
              return false;
            }
          };
          const bodyType = img.class("Command.CharacterBody").type.object, wbType = img.class("Command.WeaponBody").type.object;
          const timeC = core.class("UnityEngine.Time");
          const CAST_IDS = Object.keys(CAST).map(Number);
          let cast = null, castState = null;
          const CLIPS = { idle: "idle_001_02_lp", run: "run_001_02_lp", step: "step_b_001", win: "win_001_01" };
          let abC = null;
          try {
            abC = Il2Cpp.domain.assembly("UnityEngine.AssetBundleModule").image.class("UnityEngine.AssetBundle");
          } catch (e) {
            wlog(`! drawcast: no AssetBundle class - ${e}`);
          }
          const clipName = (o) => {
            try {
              return o.method("get_name").invoke().content || "";
            } catch (e) {
              return "";
            }
          };
          const resolveClips = (k) => {
            const want2 = Object.assign({}, CLIPS, { atk: CAST[k.c].s }), full = {}, src = {};
            for (const key in want2) full[key] = `anim_ch${p3(k.c)}_${want2[key]}`;
            try {
              const ctl = k.data.field("Controller").value, arr = ctl.method("get_animationClips").invoke();
              for (let i = 0; i < arr.length; i++) {
                const cl = arr.get(i), nm = clipName(cl);
                for (const key in full) if (!k.clips[key] && nm === full[key]) {
                  k.clips[key] = cl;
                  src[key] = "controller";
                }
              }
            } catch (e) {
              wlog(`! drawcast controller clips: ${e}`);
            }
            const left = Object.keys(full).filter((key) => !k.clips[key]);
            if (left.length && abC) try {
              const fo = core.class("UnityEngine.Resources").method("FindObjectsOfTypeAll", 1).invoke(abC.type.object), list = [];
              for (let i = 0; i < fo.length; i++) list.push(new Il2Cpp.Object(fo.get(i).handle));
              const tag = `character/${p3(k.c)}/motion`;
              const nmOf = (b) => {
                try {
                  return b.method("get_name").invoke().content || "";
                } catch (e) {
                  return "?";
                }
              };
              const mine = list.filter((b) => nmOf(b).includes(tag));
              const mSync = abC.tryMethod("LoadAsset", 2) || abC.tryMethod("LoadAsset_Internal", 2), mAsync = abC.tryMethod("LoadAssetAsync", 2) || abC.tryMethod("LoadAssetAsync_Internal", 2);
              for (const key of left) for (const b of mine.length ? mine : list) {
                let got = false;
                for (const p of [`${tag}/${full[key]}.fbx`, full[key]]) {
                  try {
                    if (mSync) {
                      const o = mSync.bind(b).invoke(Il2Cpp.string(p), AC.type.object);
                      if (!o.isNull()) {
                        k.clips[key] = new Il2Cpp.Object(o.handle);
                        src[key] = "bundle";
                        got = true;
                        break;
                      }
                    } else if (mAsync) {
                      const r = mAsync.bind(b).invoke(Il2Cpp.string(p), AC.type.object);
                      if (!r.isNull()) {
                        (k.reqs = k.reqs || {})[key] = r;
                        src[key] = "bundle-async";
                        got = true;
                        break;
                      }
                    }
                  } catch (e) {
                  }
                }
                if (got) break;
              }
              const ms = abC.methods.map((m) => m.name).filter((n) => /Load|Contains|Names/.test(n));
              if (!mine.length || left.some((key) => !src[key])) wlog(`${ts()} drawcast: bundles ${list.length} loaded, ${mine.length} named like ${tag} [${mine.map(nmOf).join(", ")}]; AssetBundle has ${ms.join(" ")}`);
            } catch (e) {
              wlog(`! drawcast bundle clips: ${e}`);
            }
            wlog(`${ts()} drawcast: clips ${Object.keys(full).map((key) => `${key}:${src[key] || "MISSING"}`).join(" ")}`);
          };
          const castLoad = (c) => {
            const pairs = CAST[c].o.split(" ").map((s) => s.split(":").map(Number));
            const [co, wo] = pick(pairs);
            const k = { c, co, wo, clips: {}, missing: [], prefab: null, wprefab: null, data: null };
            cast = k;
            try {
              {
                const my = gen, cp = charPath.invoke(c, c * 1e3 + co).content || "";
                const cb = Il2Cpp.delegate(Action1.inflate(CAD), (d) => {
                  if (my !== gen) return;
                  try {
                    if (d.isNull()) {
                      wlog(`${ts()} drawcast: ${cp} - asset data NULL`);
                      return;
                    }
                    k.data = d.field("data").value;
                    k.prefab = d.field("prefab").value.method("get_gameObject").invoke();
                  } catch (e) {
                    wlog(`! drawcast char ${c}: ${e}`);
                  }
                });
                keep.push(cb);
                subGeneric.inflate(CAD).invoke(loadGeneric.inflate(CAD).invoke(Il2Cpp.string(cp), false), cb);
              }
              let wp = weapPath.invoke(c, c * 1e3 + wo).content || "";
              if (!wp.includes(`we${p3(c)}${p3(wo)}`)) {
                wp = weapPath.invoke(c, wo).content || "";
                if (!wp.includes(`we${p3(c)}${p3(wo)}`)) wp = "";
              }
              if (wp) loadPrefab(WAD, wp, `char ${c} weapon ${p3(wo)}`, (go) => {
                k.wprefab = go;
              });
              wlog(`${ts()} drawcast: character ${c}, outfit ${p3(co)}, weapon ${p3(wo)}${wp ? "" : " (no weapon path)"}, attack ${CAST[c].s}`);
            } catch (e) {
              wlog(`! drawcast load: ${e}`);
            }
          };
          const castReady = (k) => k.prefab && !k.prefab.isNull() && k.data && !k.data.isNull();
          const introBundles = {};
          const ownIntro = (c, gname) => {
            if (!abC || !gname) return null;
            const key = `ch${p3(c)}`;
            if (!(key in introBundles)) {
              introBundles[key] = null;
              try {
                const path = `${GAMEDIR}\\ffec-mods\\intro\\ffec_intro_${key}`;
                let exists = false;
                try {
                  const f = new File(path, "rb");
                  f.close();
                  exists = true;
                } catch (e) {
                }
                if (!exists) return null;
                const lf = abC.tryMethod("LoadFromFile", 1);
                const b2 = lf ? lf.invoke(Il2Cpp.string(path)) : abC.method("LoadFromFile_Internal", 3).invoke(Il2Cpp.string(path), 0, uint64(0));
                if (b2 && !b2.isNull()) {
                  introBundles[key] = b2;
                  wlog(`${ts()} drawcast: own intro bundle ${key} loaded`);
                }
              } catch (e) {
                wlog(`! drawcast own intro bundle ${key}: ${e}`);
              }
            }
            const b = introBundles[key];
            if (!b) return null;
            const name = gname.replace("ch001", key);
            try {
              const m = b.tryMethod("LoadAsset", 2) || b.tryMethod("LoadAsset_Internal", 2);
              const o = m.invoke(Il2Cpp.string(name), AC.type.object);
              if (o && !o.isNull()) return new Il2Cpp.Object(o.handle);
            } catch (e) {
              wlog(`! drawcast own intro clip ${name}: ${e}`);
            }
            wlog(`${ts()} drawcast: ${name} not in the ${key} bundle - following Cloud instead`);
            return null;
          };
          const castEnd = () => {
            const st = castState;
            castState = null;
            if (st) try {
              st.pa.method("CleanUp").invoke();
            } catch (e) {
            }
            if (st && st.own) try {
              st.own.apa.field("m_Clip").value = st.own.orig;
            } catch (e) {
            }
          };
          const castSetup = (p) => {
            const k = p.cast, me = p.me, cloud = p.orig;
            resolveClips(k);
            if (!k.clips.idle || !k.clips.run) {
              wlog(`${ts()} drawcast: character ${k.c} has no idle/run clip - plays Cloud's moves this time`);
              return;
            }
            if (!k.clips.atk) k.clips.atk = k.clips.win || k.clips.idle;
            const model = findDeep(me.field("_offsetSpace").value, (n) => n.endsWith("(Clone)") && n.startsWith(`pfb_ch${p3(k.c)}`));
            if (!model) {
              wlog(`${ts()} drawcast: character ${k.c} model not found under the offset space`);
              return;
            }
            const mgo = model.method("get_gameObject").invoke();
            for (const x of compsOf(mgo, aTypeC)) try {
              x.method("set_cullingMode").invoke(0);
              x.method("set_applyRootMotion").invoke(false);
            } catch (e) {
            }
            try {
              for (const r of compsOf(mgo, core.class("UnityEngine.SkinnedMeshRenderer").type.object)) r.method("set_updateWhenOffscreen").invoke(true);
            } catch (e) {
            }
            if (k.wprefab && !k.wprefab.isNull()) try {
              const inst = instantiate.invoke(k.wprefab, model, false);
              const wb = inst.method("GetComponent").overload("System.Type").invoke(wbType);
              const body = mgo.method("GetComponent").overload("System.Type").invoke(bodyType);
              body.method("EquipWeapon").invoke(wb, Il2Cpp.string("Main"));
            } catch (e) {
              wlog(`! drawcast weapon: ${e}`);
            }
            const dir = me.field("_playableDirector").value, tl = dir.method("get_playableAsset").invoke();
            let track = null;
            for (let i = 0, n = tl.method("get_outputTrackCount").invoke(); i < n; i++) {
              const t = tl.method("GetOutputTrack").invoke(i);
              if ((t.method("get_name").invoke().content || "") === "CharacterAnimationTrack") {
                track = t;
                break;
              }
            }
            const ct = cloud.method("get_transform").invoke();
            const cgo = instantiate.invoke(cloud, ct.method("get_parent").invoke(), false);
            const gt = cgo.method("get_transform").invoke();
            gt.method("set_localPosition").invoke(ct.method("get_localPosition").invoke());
            gt.method("set_localRotation").invoke(ct.method("get_localRotation").invoke());
            gt.method("set_localScale").invoke(ct.method("get_localScale").invoke());
            cgo.method("SetActive").invoke(true);
            const cans = compsOf(cgo, aTypeC), cAn = cans.length ? cans.get(0) : null;
            if (!track || !cAn) {
              wlog(`${ts()} drawcast: no CharacterAnimationTrack (${!!track}) or Cloud animator (${!!cAn})`);
              return;
            }
            cAn.method("set_cullingMode").invoke(0);
            for (const r of compsOf(cgo, rTypeC)) try {
              r.method("set_enabled").invoke(false);
            } catch (e) {
            }
            dir.method("SetGenericBinding").invoke(track, cAn);
            try {
              dir.method("RebuildGraph").invoke();
            } catch (e) {
              wlog(`! drawcast rebuild: ${e}`);
            }
            const croot = findDeep(gt, (n) => n === "root");
            if (!croot) {
              wlog(`${ts()} drawcast: Cloud has no root bone`);
              return;
            }
            let gclip = null, gstart = 0, gin = 0, gscale = 1;
            try {
              const tc = track.field("m_Clips").value.method("get_Item").invoke(0);
              gstart = tc.field("m_Start").value;
              gin = tc.field("m_ClipIn").value;
              gscale = tc.field("m_TimeScale").value || 1;
              const pa0 = tc.field("m_Asset").value;
              gclip = new Il2Cpp.Object(pa0.handle).field("m_Clip").value;
              if (gclip.isNull()) gclip = null;
            } catch (e) {
              wlog(`! drawcast cloud clip: ${e}`);
            }
            if (!gclip) {
              wlog(`${ts()} drawcast: Cloud's clip not found on the track`);
              return;
            }
            const ccen = findDeep(gt, (n) => n === "center");
            if (!ccen) {
              wlog(`${ts()} drawcast: Cloud has no center bone`);
              return;
            }
            try {
              cAn.method("set_enabled").invoke(false);
            } catch (e) {
            }
            const extra = [];
            try {
              const grp = track.method("get_parent").invoke();
              for (let i = 0, n = tl.method("get_outputTrackCount").invoke(); i < n; i++) {
                const t2 = tl.method("GetOutputTrack").invoke(i);
                if (t2.handle.equals(track.handle) || t2.class.name !== "AnimationTrack") continue;
                if (!t2.method("get_parent").invoke().handle.equals(grp.handle)) continue;
                const ic = t2.field("m_InfiniteClip").value;
                if (!ic.isNull()) extra.push(ic);
                try {
                  const cl = t2.field("m_Clips").value;
                  for (let j = 0, m = cl.method("get_Count").invoke(); j < m; j++) {
                    const a = cl.method("get_Item").invoke(j).field("m_Asset").value;
                    const c2 = new Il2Cpp.Object(a.handle).field("m_Clip").value;
                    if (!c2.isNull()) extra.push(c2);
                  }
                } catch (e) {
                }
              }
            } catch (e) {
              wlog(`! drawcast other tracks: ${e}`);
            }
            wlog(`${ts()} drawcast: Cloud's other track clips: ${extra.map((c) => clipName(c)).join(", ") || "none"}`);
            const pa = CPA.new();
            pa.method("Setup").invoke(mgo);
            try {
              pa.method("SetTimeUpdateMode").invoke(3);
            } catch (e) {
              wlog(`! drawcast update mode: ${e}`);
            }
            const tname = tl.method("get_name").invoke().content || "";
            const sc = SCENE_BEATS[tname] || SCENE_BEATS.timeline_gacha_000001;
            const space = me.field("_offsetSpace").value;
            let scaler = null, rig = null;
            try {
              for (let i = 0, n = space.method("get_childCount").invoke(); i < n; i++) {
                const c = space.method("GetChild").invoke(i);
                const nm = nameOf(c);
                if (nm.startsWith("anim_ch001_gacha") && nm.endsWith("_cam")) {
                  rig = c;
                  break;
                }
              }
              if (rig) {
                const GO = core.class("UnityEngine.GameObject"), sgo = GO.alloc();
                sgo.method(".ctor").overload("System.String").invoke(Il2Cpp.string("ffec_cam_scale"));
                scaler = sgo.method("get_transform").invoke();
                scaler.method("SetParent").overload("UnityEngine.Transform", "System.Boolean").invoke(space, false);
                rig.method("SetParent").overload("UnityEngine.Transform", "System.Boolean").invoke(scaler, false);
              } else wlog(`${ts()} drawcast: camera rig not found - camera left as is`);
            } catch (e) {
              wlog(`! drawcast camera: ${e}`);
              scaler = null;
            }
            const chead = findDeep(gt, (n) => n === "head"), mhead = findDeep(model, (n) => n === "head");
            castEnd();
            let enemy = null;
            try {
              const eo = findDeep(space, (n) => /^pfb_mo\d+/.test(n) && !n.includes("(Clone)"));
              if (eo) enemy = findDeep(eo, (n) => n === "center") || eo;
            } catch (e) {
            }
            wlog(`${ts()} drawcast: enemy ${enemy ? nameOf(enemy) : "not found"}`);
            castState = {
              k,
              extra,
              enemy,
              gname: gclip.method("get_name").invoke().content || "",
              cut: me.handle,
              dir,
              model,
              croot,
              ccen,
              pa,
              space,
              scaler,
              chead,
              mhead,
              mroot: findDeep(model, (n) => n === "root"),
              camR: 1,
              frames: 0,
              ghost: cgo,
              track,
              cAn,
              gclip,
              gstart,
              gin,
              gscale,
              rebinds: 0,
              state: "",
              speed: 0,
              last: null,
              atkAt: sc[0] - 1,
              dodgeAt: sc[1],
              atkDone: false,
              winAt: 1e9,
              winDone: false,
              stepDone: false
            };
            const mAnims = [];
            try {
              for (const x of compsOf(mgo, aTypeC)) mAnims.push(x);
            } catch (e) {
            }
            const boneMap = (t, out) => {
              for (let i = 0, n = t.method("get_childCount").invoke(); i < n; i++) {
                const c = t.method("GetChild").invoke(i), nm = nameOf(c);
                if (nm.includes("weapon")) continue;
                if (!(nm in out)) out[nm] = c;
                if (nm !== "head") boneMap(c, out);
              }
              return out;
            };
            castState.play = (key, loop) => {
              const st = castState;
              if (key === "walk") {
                if (!st.pairs) {
                  const a = boneMap(gt, {}), b = boneMap(model, {});
                  st.pairs = Object.keys(a).filter((n) => n !== "root" && b[n]).map((n) => [a[n], b[n]]);
                  st.mcen = b.center || null;
                  wlog(`${ts()} drawcast: walk uses Cloud's motion on ${st.pairs.length} bones`);
                }
                if (st.state !== "walk") {
                  try {
                    pa.method("Stop").invoke();
                  } catch (e) {
                  }
                  for (const x of mAnims) try {
                    x.method("set_enabled").invoke(false);
                  } catch (e) {
                  }
                }
                st.state = "walk";
                return true;
              }
              if (st.state === "walk") for (const x of mAnims) try {
                x.method("set_enabled").invoke(true);
              } catch (e) {
              }
              const c = k.clips[key];
              if (!c) return false;
              pa.method("Play").invoke(c, loop);
              st.state = key;
              return true;
            };
            const own = ownIntro(k.c, castState.gname);
            if (own) try {
              const mAn = mAnims[0];
              const apa = new Il2Cpp.Object(track.field("m_Clips").value.method("get_Item").invoke(0).field("m_Asset").value.handle);
              const t0 = dir.method("get_time").invoke(), binds = [];
              castState.own = { apa, orig: apa.field("m_Clip").value, binds, t0 };
              try {
                pa.method("CleanUp").invoke();
              } catch (e) {
              }
              apa.field("m_Clip").value = own;
              binds.push([track, dir.method("GetGenericBinding").invoke(track)]);
              dir.method("SetGenericBinding").invoke(track, mAn);
              const grp = track.method("get_parent").invoke();
              for (let i = 0, n = tl.method("get_outputTrackCount").invoke(); i < n; i++) {
                const t2 = tl.method("GetOutputTrack").invoke(i);
                if (!t2.handle.equals(track.handle) && t2.class.name === "AnimationTrack" && t2.method("get_parent").invoke().handle.equals(grp.handle)) {
                  binds.push([t2, dir.method("GetGenericBinding").invoke(t2)]);
                  dir.method("SetGenericBinding").invoke(t2, mAn);
                }
              }
              dir.method("RebuildGraph").invoke();
              dir.method("set_time").invoke(t0);
              dir.method("Play", 0).invoke();
              castState.cAn = mAn;
              wlog(`${ts()} drawcast: ${tname} - character ${k.c} plays its own intro ${clipName(own)}`);
              return;
            } catch (e) {
              wlog(`! drawcast own intro: ${e} - following Cloud instead`);
              const o = castState.own;
              castState.own = null;
              if (o) try {
                o.apa.field("m_Clip").value = o.orig;
                for (const [t2, b] of o.binds) dir.method("SetGenericBinding").invoke(t2, b);
                dir.method("RebuildGraph").invoke();
                dir.method("set_time").invoke(o.t0);
                dir.method("Play", 0).invoke();
              } catch (e2) {
                wlog(`! drawcast own intro undo: ${e2}`);
              }
            }
            castState.play("idle", true);
            wlog(`${ts()} drawcast: ${tname} - character ${k.c} outfit ${p3(k.co)} on, own moves (attack ${CAST[k.c].s} at ${castState.atkAt.toFixed(2)}s)${k.missing.length ? ", missing " + k.missing.join("/") : ""}`);
          };
          const castTick = () => {
            const st = castState;
            let step = "";
            const bad = (e) => {
              st.errs = (st.errs || 0) + 1;
              if (st.errs <= 6) wlog(`! drawcast tick [${step}]: ${e}`);
              if (st.errs > 200) {
                wlog(`${ts()} drawcast: too many tick errors - stopped`);
                castState = null;
              }
            };
            let t = 0;
            try {
              step = "time";
              t = st.dir.method("get_time").invoke();
            } catch (e) {
              bad(e);
              return;
            }
            try {
              step = "binding";
              const b = st.dir.method("GetGenericBinding").invoke(st.track);
              if (b.isNull() || !b.handle.equals(st.cAn.handle)) {
                const playing = st.dir.method("get_state").invoke() === 1;
                st.dir.method("SetGenericBinding").invoke(st.track, st.cAn);
                st.dir.method("RebuildGraph").invoke();
                st.dir.method("set_time").invoke(t);
                if (playing) st.dir.method("Play", 0).invoke();
                if (++st.rebinds <= 4) wlog(`${ts()} drawcast: track taken back from ${b.isNull() ? "nothing" : clipName(b)} at ${t.toFixed(2)}s`);
              }
            } catch (e) {
              bad(e);
            }
            step = "alive";
            if (!aliveU(st.croot) || !aliveU(st.model)) {
              wlog(`${ts()} drawcast: ${aliveU(st.croot) ? "character" : "Cloud's copy"} is gone - stopped`);
              castState = null;
              return;
            }
            if (!st.own) try {
              step = "animate";
              st.pa.method("Update").invoke(timeC.method("get_deltaTime").invoke());
            } catch (e) {
              bad(e);
            }
            if (!st.own) try {
              step = "sample";
              for (const c of st.extra) c.method("SampleAnimation").invoke(st.ghost, t);
              st.gclip.method("SampleAnimation").invoke(st.ghost, (t - st.gstart) * st.gscale + st.gin);
            } catch (e) {
              bad(e);
            }
            if (!st.own) try {
              step = "center position";
              const pos = st.ccen.method("get_position").invoke(), ry = st.croot.method("get_position").invoke().field("y").value;
              const x = pos.field("x").value, z = pos.field("z").value, dt = Math.max(1e-3, timeC.method("get_deltaTime").invoke());
              const jump = st.last && Math.hypot(x - st.last[0], z - st.last[1]) >= 0.5;
              if (!st.f || jump) st.f = [x, z];
              else {
                const a = 1 - Math.exp(-dt / (st.atkDone ? 0.6 : 0.15));
                st.f = [st.f[0] + (x - st.f[0]) * a, st.f[1] + (z - st.f[1]) * a];
              }
              if (st.last && !jump) st.speed = st.speed * 0.85 + 0.15 * (Math.hypot(x - st.last[0], z - st.last[1]) / dt);
              else if (jump) st.speed = 0;
              st.last = [x, z];
              pos.field("x").value = st.f[0];
              pos.field("z").value = st.f[1];
              pos.field("y").value = ry;
              step = "set position";
              st.model.method("set_position").invoke(pos);
            } catch (e) {
              bad(e);
            }
            if (!st.own) try {
              step = "rotation";
              if (st.enemy && aliveU(st.enemy)) {
                const ep = st.enemy.method("get_position").invoke(), dx = ep.field("x").value - st.f[0], dz = ep.field("z").value - st.f[1];
                if (Math.hypot(dx, dz) > 0.3) {
                  const e = st.model.method("get_eulerAngles").invoke();
                  e.field("x").value = 0;
                  e.field("z").value = 0;
                  e.field("y").value = Math.atan2(dx, dz) * 180 / Math.PI;
                  st.model.method("set_eulerAngles").invoke(e);
                }
              }
            } catch (e) {
              bad(e);
            }
            try {
              step = "camera";
              st.frames++;
              if (st.frames === 5 && st.chead && st.mhead && st.mroot) {
                const y = (tr) => tr.method("get_position").invoke().field("y").value;
                const hc = y(st.chead) - y(st.croot), hm = y(st.mhead) - y(st.mroot);
                if (hc > 0.1 && hm > 0.05) st.hr = hm / hc;
                if (hc > 0.1 && hm > 0.05) st.camR = Math.min(1.6, Math.max(1, hm / hc));
                wlog(`${ts()} drawcast: head height ${hm.toFixed(2)} vs Cloud ${hc.toFixed(2)} - camera x${st.camR.toFixed(2)}`);
              }
              if (st.scaler && aliveU(st.scaler) && Math.abs(st.camR - 1) > 0.03) {
                const r = st.camR, lp = st.space.method("InverseTransformPoint").overload("UnityEngine.Vector3").invoke(st.model.method("get_position").invoke());
                for (const a of ["x", "y", "z"]) lp.field(a).value = lp.field(a).value * (1 - r);
                st.scaler.method("set_localPosition").invoke(lp);
                const sc = st.scaler.method("get_localScale").invoke();
                for (const a of ["x", "y", "z"]) sc.field(a).value = r;
                st.scaler.method("set_localScale").invoke(sc);
              }
            } catch (e) {
              bad(e);
            }
            if (!st.own) try {
              step = "async clip";
              if (st.k.reqs && st.k.reqs.atk && st.atkFrom !== "bundle-async-done") {
                const r = st.k.reqs.atk;
                if (r.method("get_isDone").invoke()) {
                  const o = r.method("get_asset").invoke();
                  if (!o.isNull()) {
                    st.k.clips.atk = new Il2Cpp.Object(o.handle);
                    wlog(`${ts()} drawcast: attack clip loaded (async)`);
                  }
                  st.atkFrom = "bundle-async-done";
                }
              }
              step = "moves";
              if (!st.atkDone && t >= st.atkAt) {
                st.atkDone = true;
                let len = 0;
                try {
                  len = st.k.clips.atk.method("get_length").invoke();
                } catch (e) {
                  wlog(`! drawcast attack clip length: ${e}`);
                }
                let ok = false;
                if (len > 0) try {
                  ok = st.play("atk", false);
                } catch (e) {
                  wlog(`! drawcast attack play: ${e}`);
                }
                st.winAt = ok ? t + len : t;
              } else if (st.atkDone) {
                if (!st.winDone && t >= st.winAt) {
                  st.winDone = true;
                  try {
                    st.play("win", false);
                  } catch (e) {
                    wlog(`! drawcast win play: ${e}`);
                  }
                }
              } else if (!st.stepDone && t >= st.dodgeAt) {
                st.stepDone = true;
                if (!st.play("step", false)) st.stepDone = false;
                st.stepEnd = t + 0.45;
              } else if (st.state !== "step" || t >= st.stepEnd) {
                const want2 = st.speed > 2.6 ? "run" : st.speed > 0.7 ? st.state === "run" && st.speed > 2 ? "run" : "walk" : st.state === "walk" && st.speed > 0.4 ? "walk" : "idle";
                if (want2 !== st.state && t - (st.since || 0) >= 0.5) {
                  st.play(want2, true);
                  st.since = t;
                }
              }
            } catch (e) {
              bad(e);
            }
            if (st.state === "walk" && st.pairs) try {
              step = "walk pose";
              for (const [c, m] of st.pairs) m.method("set_localRotation").invoke(c.method("get_localRotation").invoke());
              if (st.mcen) {
                const lp = st.ccen.method("get_localPosition").invoke();
                lp.field("x").value = 0;
                lp.field("z").value = 0;
                lp.field("y").value = lp.field("y").value * (st.hr || 1);
                st.mcen.method("set_localPosition").invoke(lp);
              }
            } catch (e) {
              bad(e);
            }
            try {
              step = "trace";
              if (!st.rends) st.rends = compsOf(st.model.method("get_gameObject").invoke(), core.class("UnityEngine.SkinnedMeshRenderer").type.object);
              if (t - (st.tr || -1) >= 0.25 && t < 36) {
                st.tr = t;
                let vis = 0, on = 0, n = st.rends.length;
                for (let i = 0; i < n; i++) {
                  const r = st.rends.get(i);
                  if (r.method("get_isVisible").invoke()) vis++;
                  if (r.method("get_enabled").invoke()) on++;
                }
                const mp2 = st.model.method("get_position").invoke(), cp = st.ccen.method("get_position").invoke();
                const act = st.model.method("get_gameObject").invoke().method("get_activeInHierarchy").invoke();
                const f = (v) => [v.field("x").value, v.field("y").value, v.field("z").value].map((x) => x.toFixed(2)).join(",");
                wlog(`dctrace ${t.toFixed(2)} drawn ${vis}/${n} enabled ${on} active ${act ? 1 : 0} model ${f(mp2)} cloudhip ${f(cp)} move ${st.state}`);
              }
            } catch (e) {
              bad(e);
            }
            if (!st.logged && t > 3) {
              st.logged = true;
              let p = "?";
              try {
                const v = st.ccen.method("get_position").invoke();
                p = [v.field("x").value, v.field("y").value, v.field("z").value].map((x) => x.toFixed(2)).join(",");
                const l = st.croot.method("get_localPosition").invoke();
                p += " (local " + [l.field("x").value, l.field("y").value, l.field("z").value].map((x) => x.toFixed(2)).join(",") + ")";
              } catch (e) {
              }
              wlog(`${ts()} drawcast: 3 s in - speed ${st.speed.toFixed(2)}, state ${st.state}, copy hip at ${p}, rebinds ${st.rebinds}`);
            }
            if (!st.loggedAtk && st.atkDone) {
              st.loggedAtk = true;
              wlog(`${ts()} drawcast: attack at ${t.toFixed(2)}s, then victory at ${st.winAt.toFixed(2)}s`);
            }
          };
          Interceptor.attach(img.class("Command.OutGame.Gacha.GachaCutscene").method("Update").virtualAddress, { onEnter(a) {
            if (castState && a[0].equals(castState.cut)) castTick();
          } });
          Interceptor.attach(img.class("Command.OutGame.Gacha.GachaCutsceneMainBase").method("OnDisposed").virtualAddress, { onEnter() {
            castEnd();
          } });
          Interceptor.attach(img.class("Command.OutGame.Gacha.GachaSceneBehaviour").method("OnBeginLoad").virtualAddress, { onEnter() {
            gen++;
            keep = [];
            prefab = null;
            wprefab = null;
            pend = null;
            cast = null;
            castEnd();
            if (feat.drawcast === true) {
              const c = pick(CAST_IDS);
              if (c !== 1) {
                castLoad(c);
                return;
              }
            } else if (feat.drawoutfit !== true) return;
            outfit = pick(OUTFITS);
            weapon = feat.drawmatch === true && MATCH[outfit] || pick(WEAPONS);
            try {
              loadPrefab(CAD, charPath.invoke(1, 1e3 + outfit).content || "", `outfit ${p3(outfit)}`, (go) => {
                prefab = go;
              });
              const wp = weaponPathFor(weapon);
              if (wp) loadPrefab(WAD, wp, `sword ${p3(weapon)}`, (go) => {
                wprefab = go;
              });
            } catch (e) {
              wlog(`! drawoutfit load: ${e}`);
            }
          } });
          Interceptor.attach(cmp, function() {
            const p = pend;
            pend = null;
            if (!p) return;
            if (this.context.rax.toInt32() === 1 && !p.cast) {
              wlog(`${ts()} drawoutfit: Murasame draw - left alone`);
              return;
            }
            try {
              p.me.field("_characterWearObject").value = p.cast ? p.cast.prefab : prefab;
              this.context.rax = ptr(1);
              p.go = true;
            } catch (e) {
              wlog(`! drawoutfit swap: ${e}`);
            }
          });
          Interceptor.attach(img.class("Command.OutGame.Gacha.GachaCutsceneMainBase").method("Setup", 1).virtualAddress, {
            onEnter(a) {
              this.go = false;
              this.cast = null;
              if (cast) {
                if (feat.drawcast !== true || !castReady(cast)) {
                  wlog(`${ts()} drawcast: character ${cast.c} not loaded in time - plain Cloud`);
                  return;
                }
                this.cast = cast;
              } else if (feat.drawoutfit !== true && feat.drawcast !== true || !prefab || prefab.isNull() || !wprefab || wprefab.isNull()) return;
              this.me = new Il2Cpp.Object(a[0]);
              this.orig = this.me.field("_characterObject").value;
              pend = this;
            },
            onLeave() {
              pend = null;
              if (!this.go) return;
              if (this.cast) {
                try {
                  castSetup(this);
                } catch (e) {
                  wlog(`! drawcast setup: ${e}`);
                }
                return;
              }
              try {
                const sword = findDeep(this.orig.method("get_transform").invoke(), (n) => n.startsWith("pfb_we"));
                const model = findDeep(this.me.field("_offsetSpace").value, (n) => n.endsWith("(Clone)") && n.startsWith("pfb_ch001"));
                if (!model) {
                  wlog(`${ts()} drawoutfit: outfit ${p3(outfit)} on, model not found`);
                  return;
                }
                try {
                  const aType = Il2Cpp.domain.assembly("UnityEngine.AnimationModule").image.class("UnityEngine.Animator").type.object;
                  for (const x of compsOf(model, aType)) x.method("set_cullingMode").invoke(0);
                } catch (e) {
                  wlog(`! drawoutfit animator: ${e}`);
                }
                try {
                  for (const r of compsOf(model, core.class("UnityEngine.SkinnedMeshRenderer").type.object)) r.method("set_updateWhenOffscreen").invoke(true);
                } catch (e) {
                  wlog(`! drawoutfit meshes: ${e}`);
                }
                if (!sword) {
                  wlog(`${ts()} drawoutfit: outfit ${p3(outfit)} on, no sword found on the scene's Cloud`);
                  return;
                }
                const parentName = nameOf(sword.method("get_parent").invoke());
                const bone = findDeep(model, (n) => n === parentName);
                if (!bone) {
                  wlog(`${ts()} drawoutfit: outfit ${p3(outfit)} on, no ${parentName} bone for the sword`);
                  return;
                }
                {
                  const nt = instantiate.invoke(wprefab, bone, false).method("get_transform").invoke();
                  nt.method("set_localPosition").invoke(sword.method("get_localPosition").invoke());
                  nt.method("set_localRotation").invoke(sword.method("get_localRotation").invoke());
                  nt.method("set_localScale").invoke(sword.method("get_localScale").invoke());
                  sword.method("get_gameObject").invoke().method("SetActive").invoke(false);
                  wlog(`${ts()} drawoutfit: Cloud in outfit ${p3(outfit)} with sword ${p3(weapon)}${feat.drawmatch === true ? " (matching)" : ""}`);
                }
              } catch (e) {
                wlog(`! drawoutfit: ${e}`);
              }
            }
          });
          wlog(`drawoutfit: hooks installed (${OUTFITS.length} outfits, ${WEAPONS.length} swords; Murasame draws untouched)`);
        } catch (e) {
          wlog(`! drawoutfit hooks: ${e}`);
        }
      });
      lazy2("battleautoskip", ON0.battleautoskip, () => feat.battleautoskip, () => {
        try {
          const AUTO_MS = 300;
          const autoLater = (why) => setTimeout(() => Il2Cpp.perform(() => {
            if (feat.battleautoskip !== true) return;
            try {
              doSkip();
              if (skipping) showBtn(false);
              wlog(`${ts()} battleautoskip: ${why} - speed-up pressed, button hidden`);
            } catch (e) {
              wlog(`! battleautoskip: ${e}`);
            }
          }, "main"), AUTO_MS);
          const sseA = img.class("Command.Battle.SpecialSkillCommandEntity").methods.find((m) => m.name === "OnStartForLimitBreak" && m.parameterCount === 0);
          Interceptor.attach(sseA.virtualAddress, { onEnter() {
            if (feat.battleautoskip === true && lbOn()) autoLater("limit break");
          } });
          const bsA = img.class("Command.Battle.BossSkillCommandEntity").methods.find((m) => m.name === "OnStart" && m.parameterCount === 0);
          Interceptor.attach(bsA.virtualAddress, { onEnter() {
            if (feat.battleautoskip === true && enemySkillOn()) autoLater("enemy skill");
          } });
          const skc2 = img.class("Command.Battle.CutsceneSkipperPresenter");
          const gameBtn = (why) => {
            if (feat.battleautoskip !== true || anyLive()) return;
            wlog(`${ts()} battleautoskip: game skip button shown (${why})`);
            if (curMulti || !curBs) return;
            const o = curBs;
            setTimeout(() => Il2Cpp.perform(() => {
              try {
                new Il2Cpp.Object(o).method("SkipCutscene", 0).invoke();
                wlog(`${ts()} battleautoskip: game skip button pressed`);
              } catch (e) {
                wlog(`! battleautoskip game button: ${e}`);
              }
            }, "main"), AUTO_MS);
          };
          Interceptor.attach(skc2.method("Begin").virtualAddress, { onEnter() {
            try {
              gameBtn("Begin");
            } catch (e) {
              wlog(`! skc Begin: ${e}`);
            }
          } });
          Interceptor.attach(skc2.method("<Awake>b__14_0").virtualAddress, { onEnter() {
            try {
              gameBtn("show");
            } catch (e) {
              wlog(`! skc show: ${e}`);
            }
          } });
          try {
            const mpK = img.class("Command.MoviePlayer");
            const keyPress2 = new NativeFunction(Process.getModuleByName("GameAssembly.dll").base.add(14270288), "void", ["pointer", "pointer", "pointer"]);
            const MOVIE_MS = 600;
            const movieHook = (name, skip) => Interceptor.attach(mpK.method(name).virtualAddress, { onEnter(args) {
              if (feat.battleautoskip !== true || !skipper || !curBs || !enemyOn()) return;
              const mpo = new Il2Cpp.Object(args[0]);
              setTimeout(() => Il2Cpp.perform(() => {
                try {
                  const shown2 = mpo.method("get_IsShowSkipButton").invoke();
                  const b = mpo.field("_skipButton").value;
                  if (b.isNull()) {
                    wlog(`${ts()} battleautoskip: movie (${name}) has no skip button`);
                    return;
                  }
                  keyPress2(b.handle, NULL, NULL);
                  wlog(`${ts()} battleautoskip: movie (${name}) skip pressed (IsShowSkipButton=${shown2})`);
                } catch (e) {
                  wlog(`! battleautoskip movie: ${e}`);
                }
              }, "main"), MOVIE_MS);
            } });
            movieHook("PlayAsync");
            movieHook("PlayPreparedMovieAsync");
          } catch (e) {
            wlog(`! battleautoskip movie hooks: ${e}`);
          }
          wlog("battleautoskip: hooks installed");
        } catch (e) {
          wlog(`! battleautoskip hooks: ${e}`);
        }
      });
      if (want("clockprobe", (() => {
        try {
          return JSON.parse(File.readAllText(FEATURES).replace(/^\uFEFF/, "")).clockprobe === true;
        } catch (e) {
          return false;
        }
      })())) try {
        let ck0 = 0, ckB0 = -1;
        setInterval(() => Il2Cpp.perform(() => {
          if (!curBs) {
            ck0 = 0;
            ckB0 = -1;
            return;
          }
          try {
            const v = new Il2Cpp.Object(curBs).method("get_ElapsedBattleTime").invoke().method("get_Value").invoke();
            const now = Date.now();
            if (ckB0 < 0) {
              ck0 = now;
              ckB0 = v;
              return;
            }
            let extra = "";
            try {
              const T = Il2Cpp.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Time");
              const tm = img.class("Command.TimeManager");
              const L = (nm) => {
                const p = tm.method("get_" + nm).invoke().handle;
                return `${nm} ${p.add(40).readFloat().toFixed(2)}${p.add(44).readU8() ? " PAUSED" : ""}`;
              };
              const idx = new Il2Cpp.Object(curBs.add(208).readPointer()).method("get_Value").invoke();
              extra = ` | unity ${T.method("get_timeScale").invoke().toFixed(2)}, fps ${(1 / T.method("get_unscaledDeltaTime").invoke()).toFixed(0)}, speedIdx ${idx}, ${["Application", "Event", "Game", "GameLogic"].map(L).join(", ")}`;
            } catch (e) {
              extra = ` | ! ${e}`;
            }
            wlog(`${ts()} clock: real ${((now - ck0) / 1e3).toFixed(1)}s, battle ${(v - ckB0).toFixed(1)}s, mode ${battleMode()}, res ${curBs.add(320).readS64()}, turbo x${feat.turbomult}${extra}`);
          } catch (e) {
            wlog(`! clock: ${e}`);
          }
        }, "main"), 6e4);
      } catch (e) {
        wlog(`! clock probe: ${e}`);
      }
      if (want("tickprobe", (() => {
        try {
          return JSON.parse(File.readAllText(FEATURES).replace(/^\uFEFF/, "")).clockprobe === true;
        } catch (e) {
          return false;
        }
      })())) try {
        const gaT = Process.getModuleByName("GameAssembly.dll").base;
        let fr = 0, calls = 0, sum = 0, mx = 0, mn = 1e9, last = -1, framesWithCall = 0, callsThisFrame = 0, maxPerFrame = 0, t0 = Date.now();
        Interceptor.attach(gaT.add(13772256), { onEnter() {
          fr++;
          if (callsThisFrame) framesWithCall++;
          if (callsThisFrame > maxPerFrame) maxPerFrame = callsThisFrame;
          callsThisFrame = 0;
        } });
        Interceptor.attach(gaT.add(20177760), { onEnter(a) {
          this.c = a[0];
        }, onLeave() {
          try {
            const v = this.c.add(16).readPointer().add(664).readPointer().add(16).readFloat();
            if (last >= 0 && v > last) {
              const d = v - last;
              sum += d;
              if (d > mx) mx = d;
              if (d < mn) mn = d;
            }
            last = v;
            calls++;
            callsThisFrame++;
          } catch (e) {
          }
        } });
        setInterval(() => {
          const real = (Date.now() - t0) / 1e3;
          t0 = Date.now();
          if (calls) wlog(`${ts()} tick: ${real.toFixed(1)}s real, ${fr} frames, ${calls} logic updates (in ${framesWithCall} frames, max ${maxPerFrame}/frame), battle +${sum.toFixed(2)}s, step ${mn === 1e9 ? "-" : mn.toFixed(4)}..${mx.toFixed(4)}`);
          fr = calls = sum = mx = framesWithCall = maxPerFrame = 0;
          mn = 1e9;
        }, 6e4);
        wlog("tickprobe: installed");
      } catch (e) {
        wlog(`! tickprobe: ${e}`);
      }
      try {
        const HOSTS_S = (() => {
          try {
            const k = Process.getModuleByName("kernel32.dll").path;
            return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts";
          } catch (e) {
            return "C:\\Windows\\System32\\drivers\\etc\\hosts";
          }
        })();
        const sOurServer = () => {
          try {
            return File.readAllText(HOSTS_S).split(/\r?\n/).some((l) => !/^\s*#/.test(l) && l.includes("# ec_server") && l.includes("game-q74z3cyn.app.gl.ffviiec.com"));
          } catch (e) {
            return false;
          }
        };
        if (sOurServer()) {
          const SOLO_NAMES = { 10: "Guild Battle Bosses", 11: "Critical Threats", 12: "Seasonal Quests", 13: "Battle Quests", 14: "Story Events", 15: "Score Battles", 16: "Trials", 17: "Auto-Battle Events", 18: "Reward Events", 19: "Testing Category Probe" };
          const gaB = Process.getModuleByName("GameAssembly.dll").base;
          const tdnAddr = gaB.add(34949680), tdnOrig = new NativeFunction(tdnAddr, "pointer", ["int"]);
          Interceptor.replace(tdnAddr, new NativeCallback((t) => t >= 10 ? Il2Cpp.string(SOLO_NAMES[t] || "Events " + t).handle : tdnOrig(t), "pointer", ["int"]));
          const tcaAddr = gaB.add(29840416), tcaOrig = new NativeFunction(tcaAddr, "int", ["int"]);
          const gcm = new NativeFunction(gaB.add(10727568), "pointer", ["int", "int"]);
          let borrowed = -1;
          const borrow = () => {
            if (borrowed >= 0) return borrowed;
            borrowed = 18;
            try {
              for (const t of [4, 7, 13, 14, 15, 16, 10, 9, 11, 12, 6, 8, 5, 1, 2, 3, 17, 18]) {
                const p = gcm(t, 1);
                if (p.isNull()) continue;
                if (new Il2Cpp.Object(p).method("get_Count").invoke() === 0) {
                  borrowed = t;
                  break;
                }
              }
            } catch (e) {
              wlog(`! solocards borrow: ${e}`);
            }
            wlog(`${ts()} solocards: campaign access type borrowed ${borrowed}`);
            return borrowed;
          };
          Interceptor.replace(tcaAddr, new NativeCallback((t) => t >= 10 ? borrow() : tcaOrig(t), "int", ["int"]));
          const etp = img.class("Command.OutGame.Event.EventTopScreenPresenter");
          const setupCls = img.class("Command.OutGame.AreaBattle.AreaBattleScreenSetupParameter");
          const screenCls = img.class("Command.OutGame.AreaBattle.AreaBattleScreenPresenter");
          const uisys = img.class("UISystem");
          let soloCat = 0;
          Interceptor.attach(screenCls.method("ScreenWillOpen").virtualAddress, { onEnter(a) {
            try {
              soloCat = a[0].add(324).readS32();
            } catch (e) {
              soloCat = 0;
            }
          } });
          Interceptor.attach(img.class("Command.OutGame.AreaBattle.AreaBattleAreaGroupListCell").method("RefreshView").virtualAddress, {
            onEnter(a) {
              this.self = a[0];
            },
            onLeave() {
              if (soloCat < 10) return;
              try {
                const t = new Il2Cpp.Object(this.self).field("_titleText").value;
                if (t.isNull()) return;
                const want2 = Number(feat.solofont) > 0 ? Number(feat.solofont) : 20;
                t.method("set_enableAutoSizing").invoke(false);
                t.method("set_fontSize").invoke(want2);
              } catch (e) {
                wlog(`! solocards font: ${e}`);
              }
            }
          });
          if (feat.campaignbadges !== true) {
            const ncg = img.class("Command.OutGame.NotificationCampaignGroup");
            ncg.method("RefreshCampaigns", 1).implementation = function(models) {
              this.method("RefreshCampaigns", 1).invoke(models);
              try {
                this.method("Hide").invoke();
              } catch (e) {
              }
            };
            ncg.method("ShowIfAnyData", 0).implementation = function() {
              try {
                this.method("Hide").invoke();
              } catch (e) {
              }
            };
            wlog("solocards: campaign badges hidden");
          }
          try {
            const NAME_MAX = Number(feat.namelen) >= 10 && Number(feat.namelen) <= 30 ? Number(feat.namelen) : 20;
            const vif = img.class("Command.UI.ValidateInputField");
            vif.method("Setup", 3).implementation = function(max, empty, ctl) {
              this.method("Setup", 3).invoke(max === 10 ? NAME_MAX : max, empty, ctl);
            };
            wlog(`solocards: name length ${NAME_MAX}`);
          } catch (e) {
            wlog(`! solocards namelen: ${e}`);
          }
          wlog("solocards: installed");
        }
      } catch (e) {
        wlog(`! solocards: ${e}`);
      }
      writeCoreFeatures();
      wlog(`core features installed: ${coreOn.join(" ") || "none"} | off at game start, not installed: ${coreOff.join(" ") || "none"}`);
      setInterval(() => {
        const wasOn = lbOn();
        readFeatures();
        const late = LATE.filter((l) => !l.done && l.onNow());
        if (late.length) {
          late.forEach((l) => {
            l.done = true;
          });
          Il2Cpp.perform(() => {
            for (const l of late) {
              try {
                l.install();
                const i = coreOff.indexOf(l.name);
                if (i >= 0) coreOff.splice(i, 1);
                coreOn.push(l.name);
                wlog(`${ts()} ${l.name}: switched on mid-game - installed now, no restart`);
              } catch (e) {
                wlog(`! ${l.name} late install: ${e}`);
              }
            }
            writeCoreFeatures();
          }, "main");
        }
        if (wasOn && !lbOn() && boss.size === 0) Il2Cpp.perform(() => {
          if (boss.size !== 0) return;
          try {
            skipping = false;
            if (shown) showBtn(false);
            setTS(base);
          } catch (e) {
            wlog(`! flag re-read: ${e}`);
          }
        }, "main");
      }, 1e3);
      wlog(`ready: lb=${feat.limitbreaks} enemy=${feat.enemy} enemyskills=${feat.enemyskills} speed=${feat.speed} text=${feat.text} intro=${feat.intro} (co-op gated off)`);
    });
    if (REUNION) loadMods();
  }
});
export default require_core();
